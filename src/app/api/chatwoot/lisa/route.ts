import { after } from "next/server";
import { classify, handleEvent, verified } from "@/lib/guest-chat/website-bot";
export const maxDuration = 60;
export async function POST(req: Request) {
  const secret = process.env.LISA_CHATWOOT_SIGNING?.trim();
  if (!secret || !process.env.LISA_CHATWOOT_BOT)
    return new Response(null, { status: 503 });
  if (Number(req.headers.get("content-length")) > 500000)
    return new Response(null, { status: 413 });
  const raw = await req.text();
  if (
    !verified(
      raw,
      req.headers.get("x-chatwoot-timestamp") || "",
      req.headers.get("x-chatwoot-signature") || "",
      secret,
    )
  )
    return new Response(null, { status: 401 });
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (event?.event === "conversation_created" && event.messages?.length) {
    const m = event.messages.at(-1);
    if (m.message_type === 0 && m.sender_type === "Contact" && !m.private)
      event = {
        event: "message_created",
        conversation: event,
        id: m.id,
        inbox: { id: event.inbox_id },
        account: event.account ?? { id: event.account_id ?? m.account_id },
        content: m.content,
        message_type: "incoming",
      };
  }
  if (event)
    console.info(
      "Website bot event",
      event.event,
      event.inbox?.id,
      event.conversation?.inbox_id,
      event.message_type,
      event.conversation?.status,
      event.conversation?.meta?.assignee_type,
      event.conversation?.meta?.assignee?.type,
      classify(event) || "ignored",
    );
  if (event && classify(event))
    after(async () => {
      try {
        await handleEvent(event);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "failed";
        console.error(
          "Website bot",
          event.inbox?.id,
          /^(?:cw_(?:read|write)_\d+|catalogue_(?:\d+|key)|[a-z_]{1,24}|venue_(?:reply|review): HTTP \d+)$/.test(
            msg,
          )
            ? msg
            : "request failed",
        );
      }
    });
  return Response.json({ ok: true });
}
