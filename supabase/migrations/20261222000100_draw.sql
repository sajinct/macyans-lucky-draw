create schema macyans;
create table macyans.settings (
 id boolean primary key default true check (id),
 price integer not null check (price between 1 and 100000),
 prizes text[] not null check (cardinality(prizes)=4)
);
insert into macyans.settings(price,prizes) values
(50,array['Royal Enfield Bullet 350','iPhone 15 Pro','Apple Watch','Wireless Earbuds']);
create table macyans.sellers (
 id text primary key,
 quota integer not null check (quota >= 0)
);
create table macyans.tickets (
 rowid bigint generated always as identity primary key,
 wallet uuid not null,
 name text not null,
 phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
 code text,
 seller text references macyans.sellers,
 price integer not null,
 result text,
 created timestamptz not null default now(),
 unique(phone,code)
);
create index on macyans.tickets(wallet,rowid desc);
create index on macyans.tickets(seller);
create unique index one_bonus on macyans.tickets(wallet,phone) where code is null;
alter table macyans.tickets enable row level security;
alter table macyans.sellers enable row level security;
alter table macyans.settings enable row level security;

-- Only the Next.js server can call this transaction. Wallet and draw index come from the server.
create function public.macyans_draw(w uuid, b jsonb, sector integer)
returns jsonb language plpgsql security definer set search_path = pg_catalog,macyans as $$
declare
 op text := b->>'action';
 mobile text := b->>'phone';
 vendor text := nullif(b->>'seller','');
 cfg settings;
 amount integer;
 limit_qty integer;
 prize text;
 buyer text;
 cash integer[] := array[10,20,50,100,500,1000];
begin
 if op='admin' then
  if b ? 'settings' then
   update settings set price=(b#>>'{settings,price}')::int,
    prizes=array(select jsonb_array_elements_text(b#>'{settings,prizes}'));
  end if;
  if vendor is not null then
   insert into sellers values(vendor,(b->>'quota')::int)
   on conflict(id) do update set quota=excluded.quota;
  end if;
  return (select to_jsonb(s) from settings s) || jsonb_build_object(
   'sellers',array(select jsonb_build_object('id',s.id,'quota',s.quota,'sold',count(t.rowid))
      from sellers s left join tickets t on t.seller=s.id group by s.id),
   'sales',array(select to_jsonb(t)-'wallet'-'rowid' from tickets t order by rowid desc limit 1000));
 end if;
 select * into cfg from settings for share;
 if op='buy' then
  amount:=(b->>'qty')::int;
  if (b->>'price')::int is distinct from cfg.price then raise exception 'Price changed. Refresh to continue.'; end if;
  if amount not between 1 and 20 then raise exception 'Invalid quantity.'; end if;
  if vendor is not null then
   select quota into limit_qty from sellers where id=vendor for update;
   if limit_qty is null or limit_qty < amount+(select count(*) from tickets where seller=vendor) then
    raise exception 'Seller unavailable or quota reached.';
   end if;
  end if;
  perform pg_advisory_xact_lock(hashtext(mobile));
  if (select count(*) from tickets where phone=mobile)>50000 then raise exception 'Coupon limit reached.'; end if;
  for i in 1..amount loop
   loop
    insert into tickets(wallet,name,phone,code,seller,price)
      values(w,trim(b->>'name'),mobile,(10000+floor(random()*90000))::int::text,vendor,cfg.price)
      on conflict(phone,code) do nothing;
    exit when found;
   end loop;
  end loop;
 elsif op='spin' then
  prize:=case when sector%2=1 then 'Gift voucher ₹50' else cfg.prizes[1+sector/2] end;
  update tickets set result=prize where wallet=w and phone=mobile and code=b->>'code' and result is null;
  if not found then raise exception 'Check the mobile number and unused coupon code from this browser.'; end if;
 elsif op='bonus' then
  select max(name) into buyer from tickets where wallet=w and phone=mobile and price>0 having count(*)>=5;
  if buyer is null then raise exception 'Collect five coupons first.'; end if;
  prize:='₹'||cash[sector+1];
  insert into tickets(wallet,name,phone,price,result) values(w,buyer,mobile,0,prize)
    on conflict do nothing;
  if not found then raise exception 'Bonus already used.'; end if;
 end if;
 return to_jsonb(cfg)||jsonb_build_object('cash',cash,'result',prize,'index',sector,
  'tickets',array(select to_jsonb(t)-'wallet' from tickets t where wallet=w order by rowid desc));
end $$;
revoke all on function public.macyans_draw(uuid,jsonb,integer) from public,anon,authenticated;
grant execute on function public.macyans_draw(uuid,jsonb,integer) to service_role;
