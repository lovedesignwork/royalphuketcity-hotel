begin;
alter table public.rpc_guest_chats
  add column chatwoot_conversation_id bigint check (chatwoot_conversation_id > 0),
  add column staff_replied boolean not null default false;

-- Opt in only sessions recorded by the production website bot from this
-- release onward. The worker reads the closed chat using its temporary lease.
-- No transcript, contact details or private notes go into this queue entry.
create function notification_private.queue_lisa_chat_summary()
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
      'created_at',new.created_at))
  on conflict(source_table,request_id) do nothing;
  return new;
end; $$;
create trigger rpc_guest_chat_summary after update of ended_at on public.rpc_guest_chats
for each row execute function notification_private.queue_lisa_chat_summary();
commit;
