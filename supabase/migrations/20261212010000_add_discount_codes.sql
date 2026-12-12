-- Discount codes managed from the admin dashboard.
-- A code applies exactly one of: a fixed amount off, a percentage off, or
-- free delivery.
create table if not exists public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  discount_type text not null,
  discount_value numeric(10, 2),
  min_cart_value numeric(10, 2) not null default 0,
  max_discount numeric(10, 2),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint discount_codes_code_unique unique (code),
  constraint discount_codes_code_format_check
    check (code ~ '^[A-Z0-9_-]{3,40}$'),
  constraint discount_codes_type_check
    check (discount_type in ('fixed', 'percentage', 'free_shipping')),
  constraint discount_codes_value_check
    check (
      (discount_type = 'free_shipping' and discount_value is null)
      or (discount_type = 'fixed' and discount_value > 0)
      or (
        discount_type = 'percentage'
        and discount_value > 0
        and discount_value <= 100
      )
    ),
  constraint discount_codes_min_cart_check
    check (min_cart_value >= 0),
  constraint discount_codes_max_discount_check
    check (max_discount is null or max_discount > 0)
);

comment on table public.discount_codes is
  'Promo codes managed from the admin dashboard.';
comment on column public.discount_codes.discount_value is
  'Fixed amount in EGP for fixed codes, percentage (0-100] for percentage codes, NULL for free shipping.';
comment on column public.discount_codes.min_cart_value is
  'Minimum cart total required before the code can be used. 0 means no minimum.';
comment on column public.discount_codes.max_discount is
  'Optional cap for the computed discount. NULL means no cap.';

alter table public.discount_codes enable row level security;

-- The dashboard signs in as the admin user, so authenticated access is enough;
-- the storefront will redeem codes through a server-side check later.
drop policy if exists "authenticated can read discount codes"
  on public.discount_codes;
create policy "authenticated can read discount codes"
  on public.discount_codes
  for select
  to authenticated
  using (true);

drop policy if exists "authenticated can insert discount codes"
  on public.discount_codes;
create policy "authenticated can insert discount codes"
  on public.discount_codes
  for insert
  to authenticated
  with check (true);

drop policy if exists "authenticated can update discount codes"
  on public.discount_codes;
create policy "authenticated can update discount codes"
  on public.discount_codes
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "authenticated can delete discount codes"
  on public.discount_codes;
create policy "authenticated can delete discount codes"
  on public.discount_codes
  for delete
  to authenticated
  using (true);
