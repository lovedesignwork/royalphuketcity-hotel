begin;
create schema rpc_reviews;
revoke all on schema rpc_reviews from public, anon, authenticated, service_role;

-- Each binding is an immutable record of the verified location, bot, recipient and design.
create table rpc_reviews.binding (
 id uuid primary key default gen_random_uuid(),
 brand text not null check (brand in ('hotel','twist','yanlong')),
 account text not null check(account ~ '^accounts/[0-9]+$'),
 location text not null check(location ~ '^locations/[0-9]+$'),
 place_id text not null, bot_id text not null, bot_name text not null,
 group_id text not null check(group_id ~ '^C[0-9a-f]{32}$'), group_name text not null,
 subscription text not null, design text not null, bound_at timestamptz not null default now()
);
create function rpc_reviews.immutable() returns trigger language plpgsql as $$
begin raise exception 'Create a new verified binding'; end $$;
create trigger immutable before update or delete on rpc_reviews.binding
for each row execute function rpc_reviews.immutable();
create table rpc_reviews.activation (
 binding_id uuid primary key references rpc_reviews.binding,
 brand text not null unique, location text not null unique,
 activated_at timestamptz not null default clock_timestamp(),
 baseline_at timestamptz, scan_token text, scan_at timestamptz,
 last_scan_error text
);
create table rpc_reviews.job (
 id uuid primary key default gen_random_uuid(), binding_id uuid not null references rpc_reviews.binding,
 brand text not null, location text not null, review_id text not null,
 first_path text not null check(first_path in ('push','backup')), message_id text,
 detected_at timestamptz not null default clock_timestamp(), created_at timestamptz,
 review jsonb, stage text not null default 'fetch' check(stage in ('fetch','prepare','deliver','translate','followup','silent','done','attention')),
 followup_needed boolean not null default false,
 lease uuid, available_at timestamptz not null default now(), last_error text,
 unique(brand,location,review_id)
);
create index job_ready on rpc_reviews.job(available_at) where stage not in ('done','silent','attention');
create table rpc_reviews.push (
 job_id uuid references rpc_reviews.job, part integer not null, primary key(job_id,part),
 retry_key uuid not null unique default gen_random_uuid(), body text not null,
 first_attempt timestamptz, accepted_at timestamptz, receipt text
);
create table rpc_reviews.probe (
 nonce uuid primary key, subscription text not null, message_id text not null, received_at timestamptz not null default clock_timestamp()
);
create function rpc_reviews.wake() returns void language plpgsql set search_path='' as $$
declare secret text;
begin
 if not exists(select 1 from rpc_reviews.activation) then return; end if;
 select decrypted_secret into secret from vault.decrypted_secrets where name='rpc_line_worker_secret';
 if secret is null then raise exception 'Missing worker credential'; end if;
 perform net.http_post(url:='https://crhzxvbubvyachauomlx.supabase.co/functions/v1/google-review-events/backup',
 headers:=jsonb_build_object('Authorization','Bearer '||secret,'Content-Type','application/json'),
 body:='{}',timeout_milliseconds:=95000);
end $$;
select cron.schedule('rpc-google-review-backup','*/5 * * * *','select rpc_reviews.wake()');
commit;
