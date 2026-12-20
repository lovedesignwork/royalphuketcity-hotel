begin;
-- Only validated guest-supplied contact fields. Do not mine historic conversations.
alter table public.rpc_guest_chats add column guest_contact jsonb
  check (guest_contact is null or (jsonb_typeof(guest_contact)='object'
    and guest_contact - array['name','email','WhatsApp','phone'] = '{}'::jsonb
    and length(guest_contact::text) <= 1024));

-- Freeze the available details alongside the preferred reply method at request time.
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
      'guest_contact',nullif(new.guest_contact,'{}'::jsonb),
      'chat_channel',new.chat_channel,'follow_up_method',new.follow_up_method,
      'email',case when new.follow_up_method='email' then new.email end,
      'phone',case when new.follow_up_method<>'email' then new.phone end,
      'message',left(new.follow_up_request,500),
      'created_at',new.updated_at)))
  on conflict(source_table,request_id) do nothing;
  return new;
end; $$;
commit;
