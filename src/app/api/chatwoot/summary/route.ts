import { createServiceRoleClient } from "@/lib/supabase/server";
import { discussionSummary } from "@/lib/guest-chat/discussion";

export const maxDuration = 25;
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;

// The worker's random, two-minute lease is scoped to one claimed outbox
// entry. Neither the chat ID nor a user-supplied transcript authorizes access.
export async function POST(req: Request) {
  const deny = () => new Response(null, { status: 403 });
  const id = req.headers.get("x-line-job") || "";
  const lease =
    req.headers.get("authorization")?.match(/^Bearer ([a-f0-9-]+)$/)?.[1] || "";
  if (
    process.env.VERCEL_ENV !== "production" ||
    !uuid.test(id) ||
    !uuid.test(lease)
  )
    return deny();
  const db = createServiceRoleClient();
  const { data: job } = await db
    .from("brand_line_outbox")
    .select("brand,request_id,row_snapshot,attempts")
    .eq("id", id)
    .eq("lease", lease)
    .eq("status", "sending")
    .eq("source_table", "rpc_guest_chats")
    .is("payload", null)
    .gt("lease_until", new Date().toISOString())
    .maybeSingle();
  if (!job?.row_snapshot?.chat_summary || !job.request_id.endsWith(":summary"))
    return deny();
  const { data: chat } = await db
    .from("rpc_guest_chats")
    .select(
      "messages,follow_up,handled,staff_replied,guest_contact,follow_up_method",
    )
    .eq("id", job.request_id.split(":")[0])
    .eq("website_brand", job.brand)
    .eq("chatwoot_conversation_id", job.row_snapshot.conversation_id)
    .eq("line_enabled", true)
    .not("ended_at", "is", null)
    .maybeSingle();
  if (!chat) return deny();
  const status = chat.follow_up
    ? chat.handled
      ? "Follow-up handled"
      : "Follow-up pending"
    : chat.staff_replied
      ? "Staff joined the chat"
      : "No follow-up recorded";
  const guest = {
    guest_contact: chat.guest_contact ?? {},
    preferred: chat.follow_up ? chat.follow_up_method : null,
  };
  const headers = { "Cache-Control": "private, no-store" };
  try {
    const summary = await discussionSummary(chat.messages, job.brand);
    return Response.json({ ...summary, status, ...guest }, { headers });
  } catch {
    // Retry temporary outages. Never substitute a raw transcript in LINE.
    if (job.attempts < 3) return new Response(null, { status: 503 });
    return Response.json(
      {
        enquiry:
          "Summary unavailable. Please review this conversation in Chatwoot.",
        response: chat.messages.some(
          (m: { role: string }) => m.role === "assistant",
        )
          ? "Siriya (New) replied in the chat."
          : "No reply from Siriya (New) was recorded.",
        status,
        ...guest,
      },
      { headers },
    );
  }
}
