-- Add monthly IDR pricing columns to subscription_plans and populate launch promo pricing.

alter table public.subscription_plans
  add column if not exists monthly_price_idr integer not null default 0 check (monthly_price_idr >= 0),
  add column if not exists regular_monthly_price_idr integer check (
    regular_monthly_price_idr is null or regular_monthly_price_idr >= monthly_price_idr
  );

update public.subscription_plans
set
  monthly_price_idr = 0,
  regular_monthly_price_idr = null
where code = 'trial';

update public.subscription_plans
set
  monthly_price_idr = 99000,
  regular_monthly_price_idr = 149000
where code = 'komunitas';

update public.subscription_plans
set
  monthly_price_idr = 249000,
  regular_monthly_price_idr = 349000
where code = 'akademi';
