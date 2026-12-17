begin;
create table public.rpc_guest_information (
 id uuid primary key default gen_random_uuid(),
 category text not null check (category in ('Hotel and contact','Rooms and stays','Dining','Wellness and facilities','Meetings and weddings','Offers','Getting around','Policies','Hotel stories')),
 title text not null, body text not null, source text unique, published boolean not null default false,
 staff_edited boolean not null default false, expires_at timestamptz, updated_at timestamptz not null default now()
);
create table public.rpc_guest_chats (
 id uuid primary key default gen_random_uuid(), session_hash text not null,
 name text not null, email text not null, phone text not null default '',
 messages jsonb not null default '[]', summary text not null default '',
 follow_up boolean not null default false, handled boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 ended_at timestamptz, revision integer not null default 0, line_enabled boolean not null default false
);
create index rpc_guest_chat_sessions on public.rpc_guest_chats(session_hash,created_at desc);
create unique index rpc_one_active_guest_chat on public.rpc_guest_chats(session_hash) where ended_at is null;
create index rpc_guest_chat_idle on public.rpc_guest_chats(updated_at) where ended_at is null;
create table public.rpc_chat_budgets (bucket text primary key, requests int not null default 1, expires_at timestamptz not null);
alter table public.rpc_guest_information enable row level security;
alter table public.rpc_guest_chats enable row level security;
alter table public.rpc_chat_budgets enable row level security;
revoke all on public.rpc_guest_information,public.rpc_guest_chats,public.rpc_chat_budgets from public,anon,authenticated;
grant select, insert, update, delete on public.rpc_guest_information,public.rpc_guest_chats,public.rpc_chat_budgets to service_role;

create function public.rpc_chat_quota(key_hash text, maximum int, window_seconds int)
returns boolean language sql set search_path='' as $$
 with budget as (
 insert into public.rpc_chat_budgets as b(bucket,requests,expires_at)
 values(key_hash,1,now()+make_interval(secs=>window_seconds))
 on conflict(bucket) do update set requests=case when b.expires_at<=now() then 1 else b.requests+1 end,
 expires_at=case when b.expires_at<=now() then excluded.expires_at else b.expires_at end
 returning requests) select requests<=maximum from budget;
$$;
revoke all on function public.rpc_chat_quota(text,int,int) from public,anon,authenticated;
grant execute on function public.rpc_chat_quota(text,int,int) to service_role;

create function notification_private.queue_rpc_guest_chat() returns trigger language plpgsql set search_path='' as $$
begin
 if new.ended_at is not null and old.ended_at is null and new.line_enabled and jsonb_array_length(new.messages)>0 then
 insert into public.brand_line_outbox(brand,source_table,request_id,row_snapshot)
 values('hotel','rpc_guest_chats',new.id::text,jsonb_build_object(
 'name',new.name,'email',new.email,'phone',new.phone,'inquiry_type_label','Live chat summary',
 'subject',case when new.follow_up and not new.handled then 'Staff follow-up requested' else 'Conversation summary' end,
 'message',new.summary,'created_at',new.ended_at))
 on conflict(source_table,request_id) do nothing;
 end if;
 return new;
end; $$;
create trigger rpc_guest_chat_close after update of ended_at on public.rpc_guest_chats
for each row execute function notification_private.queue_rpc_guest_chat();
select cron.schedule('rpc-close-idle-guest-chats','* * * * *',$job$
 update public.rpc_guest_chats set ended_at=now(),revision=revision+1 where ended_at is null and updated_at<now()-interval '30 minutes';
 delete from public.rpc_chat_budgets where expires_at<now();
$job$);
commit;
