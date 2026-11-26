create table if not exists locations (
  id text primary key,
  name text not null,
  ssid text not null,
  city text not null,
  status text not null default 'online',
  created_at timestamptz not null default now()
);

create table if not exists packages (
  id text primary key,
  name text not null,
  duration_minutes integer not null check (duration_minutes > 0),
  price_cents integer not null check (price_cents >= 0),
  currency text not null,
  download_kbps integer not null check (download_kbps >= 0),
  upload_kbps integer not null check (upload_kbps >= 0),
  device_limit integer not null check (device_limit > 0),
  description text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists voucher_batches (
  id text primary key,
  package_id text not null references packages (id),
  location_id text not null references locations (id),
  quantity integer not null,
  created_by text,
  created_at timestamptz not null default now()
);

create table if not exists vouchers (
  id text primary key,
  code text not null unique,
  batch_id text references voucher_batches (id),
  package_id text not null references packages (id),
  location_id text not null references locations (id),
  price_cents integer not null check (price_cents >= 0),
  currency text not null,
  duration_minutes integer not null check (duration_minutes > 0),
  download_kbps integer not null,
  upload_kbps integer not null,
  device_limit integer not null,
  status text not null,
  sold_at timestamptz,
  activated_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists vouchers_status_idx on vouchers (status);
create index if not exists vouchers_package_idx on vouchers (package_id);

create table if not exists sales (
  id text primary key,
  voucher_id text not null references vouchers (id),
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null,
  method text not null,
  status text not null,
  attendant_name text,
  reference text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists sales_created_idx on sales (created_at);

create table if not exists sessions (
  id text primary key,
  voucher_id text not null references vouchers (id),
  location_id text not null references locations (id),
  device_id text,
  device_label text,
  status text not null,
  started_at timestamptz not null,
  last_seen_at timestamptz not null,
  ended_at timestamptz,
  download_bytes bigint not null default 0,
  upload_bytes bigint not null default 0,
  gateway_ref text,
  rate_limit text,
  session_timeout integer,
  simultaneous_use integer
);

create index if not exists sessions_status_idx on sessions (status);
create index if not exists sessions_voucher_idx on sessions (voucher_id);

create table if not exists staff (
  id text primary key,
  name text not null,
  password_hash text not null,
  role text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists staff_name_lower_idx on staff (lower(name));

create table if not exists audit_log (
  id text primary key,
  actor text,
  action text not null,
  target text,
  detail text,
  created_at timestamptz not null default now()
);

create table if not exists redeem_attempts (
  id text primary key,
  ip text not null,
  created_at timestamptz not null default now()
);

create index if not exists redeem_attempts_ip_idx on redeem_attempts (ip, created_at);

create table if not exists app_settings (
  id integer primary key,
  business_name text not null,
  currency text not null,
  support_note text not null,
  session_key text
);

insert into locations (id, name, ssid, city, status)
values ('loc_trial', 'Main desk', 'WiFiHub — Get Connected', 'Harare', 'online')
on conflict (id) do nothing;

insert into packages (
  id, name, duration_minutes, price_cents, currency, download_kbps, upload_kbps, device_limit, description, active
) values
  ('pkg_hour', 'Quick Connect', 60, 50, 'USD', 3000, 1000, 1, 'One hour from the moment the token is first used.', true),
  ('pkg_day', 'Daily Connect', 1440, 150, 'USD', 5000, 2000, 1, 'A full day from the moment the token is first used.', true)
on conflict (id) do nothing;

insert into voucher_batches (id, package_id, location_id, quantity, created_by)
values ('batch_seed', 'pkg_hour', 'loc_trial', 8, 'Trial stock')
on conflict (id) do nothing;

insert into vouchers (
  id, code, batch_id, package_id, location_id, price_cents, currency, duration_minutes,
  download_kbps, upload_kbps, device_limit, status, sold_at, activated_at, expires_at
) values
  ('v_hour_a', 'WH-7K4M-9Q2P', 'batch_seed', 'pkg_hour', 'loc_trial', 50, 'USD', 60, 3000, 1000, 1, 'available', null, null, null),
  ('v_hour_b', 'WH-M8NP-4R7K', 'batch_seed', 'pkg_hour', 'loc_trial', 50, 'USD', 60, 3000, 1000, 1, 'available', null, null, null),
  ('v_day_a', 'WH-2Q9H-K3WD', 'batch_seed', 'pkg_day', 'loc_trial', 150, 'USD', 1440, 5000, 2000, 1, 'available', null, null, null),
  ('v_active', 'WH-H3K7-P8NQ', 'batch_seed', 'pkg_hour', 'loc_trial', 50, 'USD', 60, 3000, 1000, 1, 'active', now() - interval '20 minutes', now() - interval '20 minutes', now() + interval '40 minutes'),
  ('v_sold_day', 'WH-K8N4-3Q7M', 'batch_seed', 'pkg_day', 'loc_trial', 150, 'USD', 1440, 5000, 2000, 1, 'sold', now(), null, null),
  ('v_expired', 'WH-Q4M8-2N7K', 'batch_seed', 'pkg_day', 'loc_trial', 150, 'USD', 1440, 5000, 2000, 1, 'expired', now() - interval '1 day', now() - interval '25 hours', now() - interval '1 hour'),
  ('v_disabled', 'WH-R5P2-8K3M', 'batch_seed', 'pkg_hour', 'loc_trial', 50, 'USD', 60, 3000, 1000, 1, 'disabled', null, null, null),
  ('v_pending', 'WH-N7Q2-4M8K', 'batch_seed', 'pkg_hour', 'loc_trial', 50, 'USD', 60, 3000, 1000, 1, 'sold', now(), null, null)
on conflict (id) do nothing;

insert into sales (id, voucher_id, amount_cents, currency, method, status, attendant_name, notes, created_at)
values
  ('sale_active', 'v_active', 50, 'USD', 'cash', 'confirmed', 'Trial desk', 'Sample sale', now() - interval '20 minutes'),
  ('sale_day', 'v_sold_day', 150, 'USD', 'mobile', 'confirmed', 'Trial desk', 'Waiting for the customer to enter it', now()),
  ('sale_expired', 'v_expired', 150, 'USD', 'cash', 'confirmed', 'Trial desk', 'Yesterday', now() - interval '1 day'),
  ('sale_pending', 'v_pending', 50, 'USD', 'mobile', 'pending', 'Trial desk', 'Payment not checked yet', now())
on conflict (id) do nothing;

insert into sessions (
  id, voucher_id, location_id, device_id, device_label, status, started_at, last_seen_at,
  download_bytes, upload_bytes, gateway_ref, rate_limit, session_timeout, simultaneous_use
) values (
  'sess_active', 'v_active', 'loc_trial', 'seed-device', 'Phone', 'connected',
  now() - interval '20 minutes', now() - interval '2 minutes',
  18432000, 2400000, 'mock:WH-H3K7-P8NQ', '1M/3M', 2400, 1
)
on conflict (id) do nothing;

insert into app_settings (id, business_name, currency, support_note)
values (1, 'WiFiHub', 'USD', 'Ask the attendant at the WiFiHub desk. They can sell a token for cash or check a mobile payment.')
on conflict (id) do nothing;
