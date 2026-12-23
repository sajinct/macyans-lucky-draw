-- A small aggregate for the authenticated admin dashboard. Never return wallet IDs.
create function public.macyans_demo_summary()
returns jsonb language sql stable security definer set search_path = pg_catalog, macyans as $$
  select jsonb_build_object(
    'coupons', count(code),
    'spins', count(*) filter (where code is not null and result is not null),
    'bonuses', count(*) filter (where code is null),
    'wallets', count(distinct wallet)
  ) from demo_coupons;
$$;
revoke all on function public.macyans_demo_summary() from public, anon, authenticated;
grant execute on function public.macyans_demo_summary() to service_role;
