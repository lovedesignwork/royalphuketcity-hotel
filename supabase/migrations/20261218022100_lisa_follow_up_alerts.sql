begin;
alter table public.rpc_guest_chats
  add column website_brand text check (website_brand in ('hotel','twist','yanlong','spa')),
  add column follow_up_method text check (follow_up_method in ('email','WhatsApp','phone')),
  add column follow_up_request text;

-- Queue with the revision-checked save. Idle closure, staff takeover and
-- ordinary replies never enqueue transcripts or re-send a previous request.
drop trigger rpc_guest_chat_close on public.rpc_guest_chats;
create or replace function notification_private.queue_rpc_guest_chat()
returns trigger language plpgsql set search_path='' as $$
declare
  last_message jsonb := new.messages -> -1;
  guest text := regexp_replace(new.name, '^.*? · ', '');
begin
  if not new.line_enabled or not new.follow_up or new.handled or new.ended_at is not null
    or new.website_brand is null or new.follow_up_method is null
    or nullif(trim(new.follow_up_request),'') is null
    or last_message->>'role' is distinct from 'guest'
    or coalesce(last_message->>'turn','') !~ '^cw-[0-9]+$'
    or (new.follow_up_method = 'email' and new.email !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$')
    or (new.follow_up_method <> 'email' and new.phone !~ '^[+][1-9][0-9]{6,14}$')
  then return new; end if;

  if old.follow_up and not old.handled and old.follow_up_method = new.follow_up_method
    and old.phone = new.phone and old.email = new.email
    and old.follow_up_request = new.follow_up_request
  then return new; end if;

  insert into public.brand_line_outbox(brand,source_table,request_id,row_snapshot)
  values(new.website_brand,'rpc_guest_chats',new.id::text || ':' || (last_message->>'turn'),
    jsonb_strip_nulls(jsonb_build_object(
      'name',nullif(guest,'Website guest'),
      'follow_up_method',new.follow_up_method,
      'email',case when new.follow_up_method='email' then new.email end,
      'phone',case when new.follow_up_method<>'email' then new.phone end,
      'message',left(new.follow_up_request,500),
      'created_at',new.updated_at)))
  on conflict(source_table,request_id) do nothing;
  return new;
end; $$;
create trigger rpc_guest_chat_follow_up after update of follow_up on public.rpc_guest_chats
for each row execute function notification_private.queue_rpc_guest_chat();
commit;
