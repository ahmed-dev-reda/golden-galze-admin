-- Adds the optional discount price used by the product forms.
-- `price` keeps holding the actual (original) price.
alter table public.donuts
  add column if not exists discount_price numeric(10, 2);

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'donuts_discount_price_check'
      and conrelid = 'public.donuts'::regclass
  ) then
    alter table public.donuts
      add constraint donuts_discount_price_check
      check (
        discount_price is null
        or (discount_price > 0 and discount_price < price)
      );
  end if;
end $$;

comment on column public.donuts.discount_price is
  'Optional discounted selling price. NULL means the product has no discount.'