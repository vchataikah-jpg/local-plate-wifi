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

insert into app_settings (id, business_name, currency, support_note)
values (1, 'WiFiHub', 'USD', 'Ask the attendant at the WiFiHub desk. They can sell a token for cash or check a mobile payment.')
on conflict (id) do nothing;
