import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { inboxes, venueAnswer } from "./venues";
import { publishedAnswer } from "./published-answer";
import { prepareConversation } from "./contact";
import type { ChatMessage } from "./types";

const account = 203140;
const hash = (str: string) => createHash("sha256").update(str).digest("hex");
type Assignment = {
  assignee?: { id: number; type?: string; name?: string } | null;
  assignee_type?: string;
};
export function assignedToStaff(meta?: Assignment) {
  if (!meta?.assignee) return false;
  const kind = (meta.assignee_type || meta.assignee.type || "")
    .toLowerCase()
    .replaceAll("_", "");
  return kind !== "agentbot";
}
type Event = {
  event: string;
  account?: { id: number };
  inbox?: { id: number };
  id: number;
  content?: string;
  private?: boolean;
  sender?: { type: string };
  message_type: string;
  conversation?: {
    id: number;
    inbox_id: number;
    status: string;
    meta?: Assignment;
  };
};
export function verified(
  raw: string,
  stamp: string,
  signature: string,
  key: string,
) {
  if (
    !key ||
    !/^\d{10}$/.test(stamp) ||
    Math.abs(Date.now() / 1000 - Number(stamp)) > 300 ||
    !/^sha256=[a-f\d]{64}$/.test(signature)
  )
    return false;
  const expected = createHmac("sha256", key)
    .update(stamp + "." + raw)
    .digest();
  return timingSafeEqual(expected, Buffer.from(signature.slice(7), "hex"));
}
export function classify(e: Event) {
  const c = e.conversation;
  if (
    !c ||
    e.account?.id !== account ||
    !Number.isSafeInteger(c.id) ||
    !Number.isSafeInteger(e.id) ||
    !Object.hasOwn(inboxes, c.inbox_id) ||
    e.inbox?.id !== c.inbox_id ||
    e.event !== "message_created" ||
    e.private
  )
    return null;
  if (e.message_type === "outgoing" && e.sender?.type?.toLowerCase() === "user")
    return "staff";
  if (
    e.message_type !== "incoming" ||
    c.status !== "pending" ||
    assignedToStaff(c.meta) ||
    !e.content?.trim() ||
    e.content.length > 1200
  )
    return null;
  return "guest";
}
async function chatwoot(conversation: number, text?: string) {
  const token = process.env.LISA_CHATWOOT_BOT?.trim();
  if (!token) throw Error("missing_bot");
  const resp = await fetch(
    "https://app.chatwoot.com/api/v1/accounts/" +
      account +
      "/conversations/" +
      conversation +
      (text ? "/messages" : ""),
    {
      method: text ? "POST" : "GET",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: { api_access_token: token, "Content-Type": "application/json" },
      body: text
        ? JSON.stringify({
            content: text,
            message_type: "outgoing",
            private: false,
          })
        : undefined,
    },
  );
  if (!resp.ok)
    throw Error("cw_" + (text ? "write" : "read") + "_" + resp.status);
  return resp.json();
}
type Conversation = {
  status: string;
  inbox_id: number;
  meta?: Assignment;
  messages?: {
    id: number;
    message_type: number;
    private?: boolean;
    sender_type?: string;
  }[];
};
export function stillPending(check: Conversation, inbox: number, id: number) {
  return (
    check.status === "pending" &&
    check.inbox_id === inbox &&
    !assignedToStaff(check.meta) &&
    !check.messages?.some(
      (m) =>
        !m.private &&
        ((m.sender_type === "User" && m.message_type === 1) ||
          (m.id > id && [0, 1].includes(m.message_type))),
    )
  );
}
export async function handleEvent(e: Event) {
  const kind = classify(e),
    c = e.conversation;
  if (!kind || !c) return;
  const venue = inboxes[c.inbox_id as keyof typeof inboxes];
  const db = createServiceRoleClient();
  const key = "chatwoot:" + account + ":" + c.inbox_id + ":" + c.id;
  const session = hash(key);
  const turn = "cw-" + e.id;
  async function allowance(k: string, max: number, seconds: number) {
    const r = await db.rpc("rpc_chat_quota", {
      key_hash: hash(k),
      maximum: max,
      window_seconds: seconds,
    });
    if (r.error) throw Error("quota");
    return r.data === true;
  }
  if (kind === "staff") {
    const paused = await db
      .from("rpc_guest_chats")
      .update({ ended_at: new Date().toISOString(), line_enabled: false })
      .eq("session_hash", session)
      .is("ended_at", null);
    if (paused.error) throw Error("pause");
    await allowance(key + ":staff", 1, 60 * 60 * 24 * 90);
    return;
  }
  const staffKey = hash(key + ":staff");
  async function humanActive() {
    const r = await db
      .from("rpc_chat_budgets")
      .select("bucket")
      .eq("bucket", staffKey)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (r.error) throw Error("staff_check");
    return !!r.data;
  }
  if (
    (await humanActive()) ||
    !(await allowance(key + ":" + turn, 1, 3600)) ||
    !(await allowance(key, 15, 60)) ||
    !(await allowance("cw:" + c.inbox_id, 300, 3600))
  )
    return;
  const cols = "id,revision,messages,follow_up,handled,summary,phone";
  const live = async () => {
    const r = await db
      .from("rpc_guest_chats")
      .select(cols)
      .eq("session_hash", session)
      .is("ended_at", null)
      .maybeSingle();
    if (r.error) throw Error("history");
    return r.data;
  };
  const prefix = venue.label + " · ";
  let row = await live();
  if (!row) {
    const r = await db
      .from("rpc_guest_chats")
      .insert({
        name: prefix + "Website guest",
        email: "",
        phone: "",
        session_hash: session,
        line_enabled: false,
      })
      .select(cols)
      .single();
    if (r.error && r.error.code !== "23505") throw Error("start");
    row = r.data ?? (await live());
  }
  if (!row) throw Error("session");
  const question = e.content!.trim();
  const msg: ChatMessage = { role: "guest", text: question, turn };
  // Register each guest turn before generation. A newer turn invalidates a slower draft.
  for (let attempt = 0; attempt < 4; attempt++) {
    const previous = row.messages as ChatMessage[];
    if (previous.some((m) => m.turn === turn)) return;
    const messages = [...previous, msg].sort(
      (a, b) => Number(a.turn.slice(3)) - Number(b.turn.slice(3)),
    );
    const result = await db
      .from("rpc_guest_chats")
      .update({
        messages,
        revision: row.revision + 1,
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.id)
      .eq("revision", row.revision)
      .is("ended_at", null)
      .select(cols)
      .maybeSingle();
    if (result.error) throw Error("save_turn");
    if (result.data) {
      row = result.data;
      break;
    }
    row = await live();
    if (!row || attempt === 3) return;
  }
  const history = row.messages as ChatMessage[];
  if (history.at(-1)?.turn !== turn || (await humanActive())) return;
  const prepared = prepareConversation(history.slice(0, -1), question);
  const requested = row.follow_up && !row.handled;
  const reply =
    "site" in venue
      ? await venueAnswer(venue, prepared, requested)
      : await publishedAnswer(db, prepared.question, prepared.history, {
          hasWhatsApp: !!row.phone,
          requested,
          contacts: prepared.contacts.map((c) => c.channel),
        });
  const contact =
    "contactIndex" in reply && typeof reply.contactIndex === "number"
      ? prepared.contacts[reply.contactIndex]
      : undefined;
  const guest =
    "guestName" in reply && typeof reply.guestName === "string"
      ? reply.guestName.trim().slice(0, 100)
      : "";
  const validName =
    guest &&
    history.some(
      (m) =>
        m.role === "guest" &&
        m.text.toLowerCase().includes(guest.toLowerCase()),
    );
  const current = (await chatwoot(c.id)) as Conversation;
  if (!stillPending(current, c.inbox_id, e.id))
    console.info(
      "Website bot paused",
      current.status,
      current.meta?.assignee_type,
      current.meta?.assignee?.type,
      current.inbox_id,
    );
  if (!stillPending(current, c.inbox_id, e.id) || (await humanActive())) return;
  const topic = contact
    ? "Reply by " + contact.channel + " — " + reply.topic
    : reply.topic;
  const summary = [
    ...new Set([topic, ...(row.summary || "").split("\n").filter(Boolean)]),
  ]
    .join("\n")
    .slice(0, 1800);
  const record = await db
    .from("rpc_guest_chats")
    .update({
      summary,
      updated_at: new Date().toISOString(),
      revision: row.revision + 1,
      ...(validName ? { name: prefix + guest } : {}),
      ...(contact
        ? {
            email: contact.channel === "email" ? contact.value : "",
            phone: contact.channel !== "email" ? contact.value : "",
            follow_up: true,
            handled: false,
          }
        : {}),
    })
    .eq("id", row.id)
    .eq("revision", row.revision)
    .is("ended_at", null)
    .select("id")
    .maybeSingle();
  if (record.error) throw Error("save_request");
  if (!record.data || (await humanActive())) return;
  await chatwoot(c.id, reply.text);
  const saved = await db
    .from("rpc_guest_chats")
    .update({
      messages: [
        ...history,
        { role: "assistant", turn, text: reply.text, offer: reply.offer },
      ],
      revision: row.revision + 2,
    })
    .eq("id", row.id)
    .eq("revision", row.revision + 1)
    .is("ended_at", null);
  if (saved.error) throw Error("save_reply");
  console.info("Website bot replied", c.inbox_id);
}
