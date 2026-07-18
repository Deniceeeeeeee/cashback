create extension if not exists "pgcrypto";

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  timezone text not null default 'Asia/Kuala_Lumpur',
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  public_id uuid not null unique default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  route_type text not null check (route_type in ('plasma', 'etherfi')),
  platform text check (platform in ('Wise', 'Plasma One', 'Binance', 'ether.fi')),
  transaction_type text not null,
  transaction_date date not null,
  transaction_time time,
  month_key text not null,
  input_amount numeric,
  input_currency text,
  output_amount numeric,
  output_currency text,
  fee_amount numeric,
  fee_currency text,
  actual_exchange_rate numeric,
  historical_exchange_rate numeric,
  historical_rate_date date,
  historical_rate_source text,
  network text,
  status text,
  confirmed boolean not null default false,
  card_spending_usd numeric not null default 0,
  manual_fees_usd numeric not null default 0,
  realized_cashback_usd numeric not null default 0,
  unrealized_cashback_usd numeric not null default 0,
  pending_cashback_usd numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cashback_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  app text not null check (app in ('plasma', 'etherfi')),
  reward_token text not null,
  reward_token_amount numeric,
  app_displayed_usd_value numeric,
  expected_cashback_usd numeric,
  realized_usd_amount numeric,
  conversion_rate numeric,
  conversion_date date,
  reward_status text not null default 'pending' check (reward_status in ('pending', 'unrealized', 'realized')),
  created_at timestamptz not null default now()
);

create table public.cashback_rules (
  id uuid primary key default gen_random_uuid(),
  app text not null check (app in ('plasma', 'etherfi')),
  membership_tier text not null default 'core',
  lower_bound numeric not null,
  upper_bound numeric,
  cashback_rate numeric not null,
  effective_from date not null,
  effective_to date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.exchange_rates (
  id uuid primary key default gen_random_uuid(),
  from_currency text not null,
  to_currency text not null,
  requested_date date not null,
  effective_rate_date date not null,
  rate numeric not null,
  provider text not null,
  retrieved_at timestamptz not null default now(),
  unique (from_currency, to_currency, requested_date, provider)
);

create table public.manual_adjustments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  adjustment_type text not null,
  amount numeric not null,
  currency text not null,
  transaction_date date not null,
  description text,
  created_at timestamptz not null default now()
);

create table public.extraction_failures (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  provider text,
  reason text not null,
  created_at timestamptz not null default now()
);

create table public.system_error_logs (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  message text not null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (
    new.id,
    coalesce(new.email, ''),
    case when lower(coalesce(new.email, '')) = lower(coalesce(current_setting('app.admin_email', true), '')) then 'admin' else 'user' end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.transactions enable row level security;
alter table public.cashback_events enable row level security;
alter table public.cashback_rules enable row level security;
alter table public.exchange_rates enable row level security;
alter table public.manual_adjustments enable row level security;
alter table public.extraction_failures enable row level security;
alter table public.system_error_logs enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create policy "profiles own select" on public.profiles for select using (auth.uid() = id);
create policy "profiles own update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "transactions own all" on public.transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "cashback events own all" on public.cashback_events for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "manual adjustments own all" on public.manual_adjustments for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "extraction failures own select" on public.extraction_failures for select using (auth.uid() = user_id);
create policy "extraction failures own insert" on public.extraction_failures for insert with check (auth.uid() = user_id);

create policy "rates authenticated read" on public.exchange_rates for select to authenticated using (true);
create policy "rates authenticated insert" on public.exchange_rates for insert to authenticated with check (true);

create policy "rules authenticated read" on public.cashback_rules for select to authenticated using (true);

create policy "admin profiles read" on public.profiles for select using (public.is_admin());
create policy "admin rules all" on public.cashback_rules for all using (public.is_admin()) with check (public.is_admin());
create policy "admin logs read" on public.system_error_logs for select using (public.is_admin());
create policy "admin failures read" on public.extraction_failures for select using (public.is_admin());
