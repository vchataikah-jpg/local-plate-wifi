create table if not exists applications (
  id text primary key,
  ref text not null unique,
  owner_id text not null,
  owner_name text not null,
  phone text not null,
  city text not null,
  business_name text not null,
  trade text not null,
  years_trading integer not null,
  product_id text not null,
  amount numeric not null,
  months integer not null,
  purpose text not null,
  monthly_sales numeric not null,
  monthly_costs numeric not null,
  existing_debt numeric not null,
  status text not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  disbursed_on date,
  schedule jsonb,
  events jsonb not null
);

create index if not exists applications_owner_idx on applications (owner_id);
create index if not exists applications_status_idx on applications (status);

create table if not exists desk_meta (
  id integer primary key,
  seq integer not null
);

insert into desk_meta (id, seq) values (1, 1049)
on conflict (id) do nothing;
