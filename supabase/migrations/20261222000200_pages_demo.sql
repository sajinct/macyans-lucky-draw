-- The public demo never touches sales, customers or seller quotas.
create table macyans.demo_coupons (
  rowid bigint generated always as identity primary key,
  wallet uuid not null,
  code text,
  price integer not null,
  result text,
  created timestamptz not null default now(),
  unique nulls not distinct (wallet,code)
);
create index on macyans.demo_coupons(created);
alter table macyans.demo_coupons enable row level security;
revoke all on macyans.demo_coupons from public, anon, authenticated;

create function public.macyans_demo(w uuid, op text, qty int, expected int, coupon text, sector int)
returns jsonb language plpgsql security definer set search_path = pg_catalog,macyans as $$
declare
  cfg settings;
  cash int[] := array[10,20,50,100,500,1000];
  prize text;
begin
  if w is null then raise exception 'Missing demo wallet.'; end if;
  select * into cfg from settings;
  if op='buy' then
    if qty is null or qty not between 1 and 20 then raise exception 'Invalid quantity.'; end if;
    if expected is distinct from cfg.price then raise exception 'Refresh for the latest price.'; end if;
    perform pg_advisory_xact_lock(50261222);
    if (select count(*) from demo_coupons where wallet=w and code is not null)+qty>50 then
      raise exception 'Demo limit reached. Each wallet holds up to 50 coupons.';
    end if;
    if (select count(*) from demo_coupons where created>=now()-interval '24 hours')+qty>5000 then
      raise exception 'Daily demo limit reached. Try later.';
    end if;
    for i in 1..qty loop
      loop
        insert into demo_coupons(wallet,code,price)
          values(w,(10000+floor(random()*90000))::int::text,cfg.price)
          on conflict do nothing;
        exit when found;
      end loop;
    end loop;
  elsif op='spin' and sector between 0 and 7 then
    prize:=case when sector%2=1 then 'Gift voucher ₹50' else cfg.prizes[1+sector/2] end;
    update demo_coupons set result=prize where wallet=w and code=coupon and result is null;
    if not found then raise exception 'Choose an unused coupon in My Coupons.'; end if;
  elsif op='bonus' and sector between 0 and 5 then
    if (select count(code) from demo_coupons where wallet=w)<5 then raise exception 'Collect five coupons first.'; end if;
    prize:='₹'||cash[sector+1];
    insert into demo_coupons(wallet,price,result) values(w,0,prize) on conflict do nothing;
    if not found then raise exception 'Bonus already used.'; end if;
  elsif op is distinct from 'load' then
    raise exception 'Invalid action.';
  end if;
  return jsonb_build_object('price',cfg.price,'prizes',cfg.prizes,'result',prize,'cash',cash,'index',sector,
    'tickets',array(select jsonb_build_object('rowid',rowid,'code',code,'price',price,'result',result,'phone','Demo wallet')
       from demo_coupons where wallet=w order by rowid desc));
end $$;
revoke all on function public.macyans_demo(uuid,text,int,int,text,int) from public, anon, authenticated;
grant execute on function public.macyans_demo(uuid,text,int,int,text,int) to service_role;
