-- Homepage welcome copy editable from the admin dashboard.
--
-- Run this once in the Supabase SQL editor (or as a migration). The storefront
-- falls back to the built-in copy until these objects exist.

alter table public.store_settings
  add column if not exists welcome_message text not null default 'من هنا',
  add column if not exists welcome_paragraph text not null
    default 'تقدر تحجز الدونتس اللي بتحبها لبكره 😊';

create or replace function public.get_storefront_content()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'welcomeMessage',
    coalesce(nullif(btrim(welcome_message), ''), 'من هنا'),
    'welcomeParagraph',
    coalesce(
      nullif(btrim(welcome_paragraph), ''),
      'تقدر تحجز الدونتس اللي بتحبها لبكره 😊'
    )
  )
  from public.store_settings
  where id = true
  limit 1;
$$;

revoke all on function public.get_storefront_content() from public;
grant execute on function public.get_storefront_content() to anon, authenticated;
