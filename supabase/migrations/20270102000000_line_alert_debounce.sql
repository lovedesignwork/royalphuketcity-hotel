begin;
alter table public.rpc_guest_chats
  add column last_guest_message_at timestamptz,
  add column last_line_notified_turn text;

drop trigger rpc_guest_chat_follow_up on public.rpc_guest_chats;
drop trigger rpc_guest_chat_summary on public.rpc_guest_chats;
drop function notification_private.queue_rpc_guest_chat();
drop function notification_private.queue_lisa_chat_summary();

create function notification_private.queue_debounced_guest_chat_line()
returns trigger language plpgsql set search_path = '' as $$
declare
  latest_guest_turn text;
  snapshot jsonb;
begin
  if not new.line_enabled or new.website_brand is null or new.chatwoot_conversation_id is null
  then return new; end if;

  select m->>'turn' into latest_guest_turn
    from jsonb_array_elements(new.messages) with ordinality as t(m, position)
    where m->>'role' = 'guest' and m->>'turn' ~ '^cw-[0-9]+$'
    order by position desc limit 1;
  if latest_guest_turn is null or latest_guest_turn = new.last_line_notified_turn
  then return new; end if;

  snapshot := jsonb_build_object(
    'chat_summary', true, 'conversation_id', new.chatwoot_conversation_id,
    'last_guest_turn', latest_guest_turn,
    'last_guest_at', coalesce(new.last_guest_message_at, new.updated_at),
    'follow_up', new.follow_up, 'follow_up_method', new.follow_up_method,
    'guest_contact', new.guest_contact, 'chat_channel', new.chat_channel,
    'created_at', new.created_at);

  update public.brand_line_outbox
    set next_attempt_at = now() + interval '5 minutes', payload = null, row_snapshot = snapshot,
        -- An unsent legacy per-turn job must also be addressable by the summary endpoint.
        request_id = case when request_id ~ '^[^:]+:cw-[0-9]+$'
          then new.id::text || ':alert:' || latest_guest_turn else request_id end
    where id = (
      select id from public.brand_line_outbox
      where source_table = 'rpc_guest_chats' and request_id like new.id::text || ':%'
        and status = 'pending'
      order by created_at limit 1 for update
    );
  if not found then
    insert into public.brand_line_outbox(brand,source_table,request_id,next_attempt_at,row_snapshot)
      values(new.website_brand,'rpc_guest_chats',new.id::text || ':alert:' || latest_guest_turn,
        now() + interval '5 minutes',snapshot)
      on conflict(source_table,request_id) do nothing;
  end if;
  return new;
end;
$$;
create trigger rpc_guest_chat_line after insert or update of messages, last_guest_message_at,
  follow_up, follow_up_method, guest_contact, ended_at, line_enabled, website_brand, chatwoot_conversation_id
on public.rpc_guest_chats
for each row execute function notification_private.queue_debounced_guest_chat_line();

create function public.defer_brand_line(p_id uuid, p_lease uuid, p_delay_seconds integer)
returns void language sql security invoker set search_path = '' as $$
  update public.brand_line_outbox set status = 'pending',
    next_attempt_at = now() + make_interval(secs => greatest(30, least(600, p_delay_seconds))),
    attempts = greatest(0, attempts - 1),
    first_attempt_at = case when attempts > 1 then first_attempt_at end,
    lease = null, lease_until = null
  where id = p_id and lease = p_lease and status = 'sending' and lease_until > now();
$$;

create function public.mark_guest_chat_line_notified(p_chat_id uuid, p_turn text)
returns void language sql security invoker set search_path = '' as $$
  update public.rpc_guest_chats set last_line_notified_turn = p_turn
  where id = p_chat_id and p_turn ~ '^cw-[0-9]+$';
$$;
revoke all on function public.defer_brand_line(uuid,uuid,integer),
  public.mark_guest_chat_line_notified(uuid,text) from public,anon,authenticated;
grant execute on function public.defer_brand_line(uuid,uuid,integer),
  public.mark_guest_chat_line_notified(uuid,text) to service_role;
notify pgrst,'reload schema';
commit;
