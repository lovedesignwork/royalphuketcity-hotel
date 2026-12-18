-- The existing hotel importer and older hotel releases can only read the hotel table.
create table public.rpc_venue_information (
  id uuid primary key default gen_random_uuid(),
  brand text not null check (brand in ('twist', 'yanlong', 'spa')),
  category text not null,
  title text not null check (length(trim(title)) between 1 and 500),
  body text not null check (length(trim(body)) between 1 and 6000),
  published boolean not null default false,
  expires_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint venue_category check (
    category in ('Hours and contact','Reservations','Offers','Policies','Getting here','Other')
    or (brand in ('twist','yanlong') and category in ('Menu and prices','Private dining'))
    or (brand = 'twist' and category = 'Events')
    or (brand = 'spa' and category in ('Treatments and prices','Packages'))
  )
);
alter table public.rpc_venue_information enable row level security;
revoke all on public.rpc_venue_information from public, anon, authenticated;
grant select, insert, update, delete on public.rpc_venue_information to service_role;
create index rpc_venue_information_lookup
  on public.rpc_venue_information (brand, published, updated_at desc);
