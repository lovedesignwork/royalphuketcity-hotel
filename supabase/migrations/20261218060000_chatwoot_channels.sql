begin;
alter table public.rpc_guest_chats add column chat_channel text check (length(chat_channel) between 1 and 64);
update public.rpc_guest_chats set chat_channel='Website chat' where chatwoot_conversation_id is not null;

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
      'chat_channel',new.chat_channel,'follow_up_method',new.follow_up_method,
      'email',case when new.follow_up_method='email' then new.email end,
      'phone',case when new.follow_up_method<>'email' then new.phone end,
      'message',left(new.follow_up_request,500),
      'created_at',new.updated_at)))
  on conflict(source_table,request_id) do nothing;
  return new;
end; $$;

create or replace function notification_private.queue_lisa_chat_summary()
returns trigger language plpgsql set search_path='' as $$
begin
  if old.ended_at is not null or new.ended_at is null or not new.line_enabled
    or new.website_brand is null or new.chatwoot_conversation_id is null
    or not exists (select 1 from jsonb_array_elements(new.messages) as m
      where m->>'role'='guest' and m->>'turn' ~ '^cw-[0-9]+$'
        and nullif(trim(m->>'text'),'') is not null)
  then return new; end if;

  insert into public.brand_line_outbox(brand,source_table,request_id,row_snapshot)
  values(new.website_brand,'rpc_guest_chats',new.id::text || ':summary',
    jsonb_build_object('chat_summary',true,'conversation_id',new.chatwoot_conversation_id,
      'created_at',new.created_at,'chat_channel',coalesce(new.chat_channel,'Website chat')))
  on conflict(source_table,request_id) do nothing;
  return new;
end; $$;
commit;
