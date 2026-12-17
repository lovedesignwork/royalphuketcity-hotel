import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prepareConversation } from "@/lib/guest-chat/contact";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { formText } from "@/lib/guest-form-validation";
import { publishedAnswer } from "@/lib/guest-chat/published-answer";
import { guestChatEnabled } from "@/lib/guest-chat/enabled";
import type { ChatMessage } from "@/lib/guest-chat/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const cookie = "rpc_guest_session";
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const tokenOf = (req: NextRequest) => req.cookies.get(cookie)?.value;
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (message: string, status: number) =>
  json({ error: message }, status);
const view = (row: {
  id: string;
  messages: ChatMessage[];
  ended_at: string | null;
  follow_up: boolean;
}) => ({
  id: row.id,
  messages: row.messages,
  ended_at: row.ended_at,
  follow_up: row.follow_up,
});
const columns =
  "id,messages,ended_at,follow_up,handled,summary,revision,phone,email";
async function latest(session: string) {
  const { data, error } = await createServiceRoleClient()
    .from("rpc_guest_chats")
    .select(columns)
    .eq("session_hash", digest(session))
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw Error("Chat storage unavailable");
  return data;
}
export async function GET(req: NextRequest) {
  if (!guestChatEnabled || process.env.LISA_CHATWOOT_BOT)
    return fail("Hotel chat is currently unavailable.", 503);
  const token = tokenOf(req);
  try {
    const row =
      token && /^[a-f0-9]{64}$/.test(token) ? await latest(token) : null;
    const res = json({ chat: row ? view(row) : null });
    if (!token || !/^[a-f0-9]{64}$/.test(token))
      res.cookies.set(cookie, randomBytes(32).toString("hex"), {
        httpOnly: true,
        secure: req.nextUrl.protocol === "https:",
        sameSite: "strict",
        path: "/api/guest-chat",
        maxAge: 60 * 60 * 24 * 30,
      });
    return res;
  } catch {
    return fail(
      "Chat history is temporarily unavailable. Please try again.",
      503,
    );
  }
}
export async function POST(req: NextRequest) {
  if (!guestChatEnabled || process.env.LISA_CHATWOOT_BOT)
    return fail("Hotel chat is currently unavailable.", 503);
  if (
    req.headers.get("origin") !== req.nextUrl.origin &&
    req.headers.get("origin") !==
      req.nextUrl.protocol + "//" + req.headers.get("host")
  )
    return fail("Open chat on the hotel website.", 403);
  const token = tokenOf(req);
  if (!token || !/^[a-f0-9]{64}$/.test(token))
    return fail("Reopen chat to reconnect.", 401);
  try {
    const raw = await req.text();
    if (raw.length > 8000) return fail("Message is too long.", 413);
    const body = JSON.parse(raw);
    const db = createServiceRoleClient();
    const ip =
      req.headers.get("x-vercel-forwarded-for")?.split(",")[0] ||
      req.headers.get("x-real-ip") ||
      "local";
    async function budget(key: string, max: number, seconds: number) {
      const { data, error } = await db.rpc("rpc_chat_quota", {
        key_hash: digest(key),
        maximum: max,
        window_seconds: seconds,
      });
      if (error) throw Error("Rate checks unavailable");
      return data === true;
    }
    if (
      !(await budget("ip:" + ip, 50, 60)) ||
      !(await budget("session:" + token, 15, 60))
    )
      return fail("Please wait a minute before sending another message.", 429);
    const question = formText(body.message),
      turn = formText(body.turn);
    if (
      body.action !== "end" &&
      (body.action !== "message" ||
        !question ||
        question.length > 1200 ||
        !/^[\da-f-]{36}$/i.test(turn))
    ) {
      return fail("Enter a message of up to 1,200 characters.", 422);
    }
    let chat = await latest(token);
    if (body.action === "message" && !body.chatId && (!chat || chat.ended_at)) {
      if (!(await budget("start:" + ip, 12, 3600)))
        return fail(
          "Too many new chats. Please contact the hotel directly.",
          429,
        );
      const { data, error } = await db
        .from("rpc_guest_chats")
        .insert({
          session_hash: digest(token),
          name: "Website guest",
          email: "",
          phone: "",
          line_enabled: false,
        })
        .select(columns)
        .single();
      if (error && error.code !== "23505") throw Error("Start failed");
      chat = data ?? (await latest(token));
    }
    if (
      !chat ||
      (chat.id !== body.chatId && (body.chatId || body.action !== "message"))
    )
      return fail("Reopen your conversation.", 409);
    if (chat.ended_at) return json({ chat: view(chat) });
    const revision = chat.revision;
    const persist = async (changes: Record<string, unknown>) => {
      const { data, error } = await db
        .from("rpc_guest_chats")
        .update({
          ...changes,
          updated_at: new Date().toISOString(),
          revision: revision + 1,
        })
        .eq("id", chat!.id)
        .eq("session_hash", digest(token))
        .eq("revision", revision)
        .is("ended_at", null)
        .select(columns)
        .maybeSingle();
      if (error) throw Error("Save failed");
      return data
        ? json({ chat: view(data) })
        : fail(
            "The chat changed in another window. Reopen it to see the latest reply.",
            409,
          );
    };
    if (body.action === "end")
      return persist({ ended_at: new Date().toISOString() });
    const messages = chat.messages as ChatMessage[];
    if (messages.some((m) => m.turn === turn))
      return json({ chat: view(chat) });
    if (messages.length >= 80)
      return fail("Please finish this chat and start a new one.", 422);
    if (
      !(await budget(
        "model:hotel",
        Number(process.env.RPC_CHAT_HOURLY_LIMIT) || 300,
        3600,
      ))
    )
      return fail("Guest chat is busy. Please try again shortly.", 429);
    const prepared = prepareConversation(messages, question);
    const reply = await publishedAnswer(
      db,
      prepared.question,
      prepared.history,
      {
        hasWhatsApp: Boolean(chat.phone),
        requested: chat.follow_up && !chat.handled,
        contacts: prepared.contacts.map((c) => c.channel),
      },
    );
    const choice =
      "contactIndex" in reply && typeof reply.contactIndex === "number"
        ? prepared.contacts[reply.contactIndex]
        : undefined;
    const guestName =
      "guestName" in reply && typeof reply.guestName === "string"
        ? reply.guestName.trim().slice(0, 120)
        : "";
    const verifiedName =
      guestName &&
      [...messages, { role: "guest", text: question }].some(
        (m) =>
          m.role === "guest" &&
          m.text.toLowerCase().includes(guestName.toLowerCase()),
      );
    const updated = [
      ...messages,
      { role: "guest", text: question, turn },
      {
        role: "assistant",
        text: reply.text,
        source: reply.source,
        offer: reply.offer,
        turn,
      },
    ];
    const topic =
      reply.topic === "Question for guest services"
        ? "Guest asked: " + question.slice(0, 220)
        : reply.topic;
    const topics = (chat.summary || "").split("\n").filter(Boolean);
    const summary = [
      ...new Set([
        choice ? "Reply by " + choice.channel + " — " + topic : topic,
        ...topics,
      ]),
    ]
      .join("\n")
      .slice(0, 1800);
    // Never acknowledge a callback before the transcript and validated contact commit together.
    return persist({
      messages: updated,
      summary,
      ...(verifiedName ? { name: guestName } : {}),
      ...(choice
        ? {
            follow_up: true,
            handled: false,
            email: choice.channel === "email" ? choice.value : "",
            phone: choice.channel !== "email" ? choice.value : "",
          }
        : {}),
    });
  } catch {
    return fail("Your message could not be saved. Please try again.", 503);
  }
}
