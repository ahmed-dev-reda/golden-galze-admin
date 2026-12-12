-- Adds the optional product description used by the admin forms and shown on
-- the storefront product card.
alter table public.donuts
  add column if not exists description text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'donuts_description_length_check'
      and conrelid = 'public.donuts'::regclass
  ) then
    alter table public.donuts
      add constraint donuts_description_length_check
      check (description is null or char_length(description) <= 2000);
  end if;
end $$;

comment on column public.donuts.description is
  'Optional product description shown on the storefront product card.';
