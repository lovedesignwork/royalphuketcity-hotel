begin;
-- An approved fictional sample has its own receipt, independent of real review deduplication.
create table rpc_reviews.sample_push (
 approval text primary key, binding jsonb not null, body text not null,
 retry_key uuid not null default gen_random_uuid() unique,
 first_attempt timestamptz not null default clock_timestamp(),
 accepted_at timestamptz, receipt text, attention boolean not null default false
);
commit;
