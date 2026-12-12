-- Apply discount codes to storefront orders.
--
-- The storefront only has the publishable (anon) key, so both the preview check
-- and the order write go through SECURITY DEFINER functions. The order wrapper
-- creates the order with the existing function and then adjusts the totals in
-- the same transaction, which keeps the database as the source of truth.
--
-- Invariant for every stored order:
--   total = subtotal + dilivery_fee - discount_amount
-- Free shipping stores discount_amount = 0 and dilivery_fee = 0.

alter table public.orders
  add column if not exists discount_code text,
  add column if not exists discount_amount numeric(10, 2) not null default 0;

comment on column public.orders.discount_code is
  'Discount code used on the order, stored uppercase. NULL when no code was used.';
comment on column public.orders.discount_amount is
  'Money taken off the order (0 for free-shipping codes).';

-- Validates a code against a cart subtotal for the checkout preview.
-- Returns { valid: true, ... } or { valid: false, error: '...' }.
create or replace function public.validate_discount_code(
  p_code text,
  p_subtotal numeric default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  v_discount public.discount_codes%rowtype;
  v_amount numeric := 0;
  v_subtotal numeric := greatest(coalesce(p_subtotal, 0), 0);
begin
  if v_code = '' then
    return jsonb_build_object('valid', false, 'error', 'empty_code');
  end if;

  select *
    into v_discount
    from public.discount_codes
   where code = v_code
     and is_active = true
   limit 1;

  if not found then
    return jsonb_build_object('valid', false, 'error', 'invalid_code');
  end if;

  if v_subtotal < coalesce(v_discount.min_cart_value, 0) then
    return jsonb_build_object(
      'valid', false,
      'error', 'min_cart_not_met',
      'code', v_discount.code,
      'discount_type', v_discount.discount_type,
      'min_cart_value', coalesce(v_discount.min_cart_value, 0)
    );
  end if;

  if v_discount.discount_type = 'free_shipping' then
    v_amount := 0;
  elsif v_discount.discount_type = 'fixed' then
    v_amount := least(coalesce(v_discount.discount_value, 0), v_subtotal);
  elsif v_discount.discount_type = 'percentage' then
    v_amount := round(
      v_subtotal * coalesce(v_discount.discount_value, 0) / 100.0,
      2
    );
  end if;

  if v_discount.discount_type <> 'free_shipping'
     and v_discount.max_discount is not null then
    v_amount := least(v_amount, v_discount.max_discount);
  end if;

  v_amount := least(greatest(v_amount, 0), v_subtotal);

  return jsonb_build_object(
    'valid', true,
    'code', v_discount.code,
    'discount_type', v_discount.discount_type,
    'discount_value', v_discount.discount_value,
    'min_cart_value', coalesce(v_discount.min_cart_value, 0),
    'max_discount', v_discount.max_discount,
    'free_shipping', v_discount.discount_type = 'free_shipping',
    'discount_amount', v_amount
  );
end;
$$;

-- Creates the guest order and applies the code atomically. If the code is
-- invalid or the minimum cart is not met, the exception rolls back the order
-- created by the inner function, so the customer is never charged full price
-- for a code that was not applied.
create or replace function public.create_guest_order_with_discount(
  p_name text,
  p_phone text,
  p_alternate_phone text,
  p_city text,
  p_address text,
  p_notes text,
  p_payment_method text,
  p_items jsonb,
  p_delivery_date date,
  p_customer_location_url text,
  p_discount_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result jsonb;
  v_code text := upper(trim(coalesce(p_discount_code, '')));
  v_order_id uuid;
  v_subtotal numeric;
  v_delivery_fee numeric;
  v_discount public.discount_codes%rowtype;
  v_discount_amount numeric := 0;
  v_new_delivery_fee numeric;
  v_new_total numeric;
begin
  -- Reuse the free-delivery wrapper when it exists so the threshold rules stay
  -- in one place. Otherwise fall back to the original order function.
  if to_regprocedure(
    'public.create_guest_order_with_free_delivery(text,text,text,text,text,text,text,jsonb,date,text)'
  ) is not null then
    execute
      'select public.create_guest_order_with_free_delivery($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)'
      into v_result
      using p_name, p_phone, p_alternate_phone, p_city, p_address,
            p_notes, p_payment_method, p_items, p_delivery_date,
            p_customer_location_url;
  else
    v_result := public.create_guest_order(
      p_name, p_phone, p_alternate_phone, p_city, p_address,
      p_notes, p_payment_method, p_items, p_delivery_date,
      p_customer_location_url
    );
  end if;

  if v_code = '' then
    return v_result;
  end if;

  v_order_id := nullif(v_result ->> 'order_id', '')::uuid;
  if v_order_id is null then
    raise exception 'order_creation_failed';
  end if;

  v_subtotal := coalesce((v_result ->> 'subtotal')::numeric, 0);
  v_delivery_fee := coalesce(
    (v_result ->> 'dilivery_fee')::numeric,
    (v_result ->> 'delivery_fee')::numeric,
    0
  );

  select *
    into v_discount
    from public.discount_codes
   where code = v_code
     and is_active = true
   limit 1;

  if not found then
    raise exception 'invalid_discount_code';
  end if;

  if v_subtotal < coalesce(v_discount.min_cart_value, 0) then
    raise exception 'discount_min_cart';
  end if;

  if v_discount.discount_type = 'free_shipping' then
    v_discount_amount := 0;
    v_new_delivery_fee := 0;
  else
    if v_discount.discount_type = 'fixed' then
      v_discount_amount := least(
        coalesce(v_discount.discount_value, 0),
        v_subtotal
      );
    elsif v_discount.discount_type = 'percentage' then
      v_discount_amount := round(
        v_subtotal * coalesce(v_discount.discount_value, 0) / 100.0,
        2
      );
    end if;

    if v_discount.max_discount is not null then
      v_discount_amount := least(v_discount_amount, v_discount.max_discount);
    end if;

    v_discount_amount := least(greatest(v_discount_amount, 0), v_subtotal);
    v_new_delivery_fee := v_delivery_fee;
  end if;

  v_new_total := round(
    v_subtotal + v_new_delivery_fee - v_discount_amount,
    2
  );

  update public.orders
     set discount_code = v_discount.code,
         discount_amount = v_discount_amount,
         dilivery_fee = v_new_delivery_fee,
         total = v_new_total
   where id = v_order_id;

  return v_result || jsonb_build_object(
    'order_id', v_order_id,
    'subtotal', v_subtotal,
    'dilivery_fee', v_new_delivery_fee,
    'discount_code', v_discount.code,
    'discount_amount', v_discount_amount,
    'discount_type', v_discount.discount_type,
    'free_shipping', v_discount.discount_type = 'free_shipping',
    'total', v_new_total
  );
end;
$$;

grant execute on function public.validate_discount_code(text, numeric)
  to anon, authenticated;
grant execute on function public.create_guest_order_with_discount(
  text, text, text, text, text, text, text, jsonb, date, text, text
) to anon, authenticated;
