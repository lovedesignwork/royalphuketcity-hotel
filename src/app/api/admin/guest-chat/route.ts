import { NextRequest, NextResponse } from "next/server";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import { categories } from "@/lib/guest-chat/types";
import type { ChatMessage } from "@/lib/guest-chat/types";
import { publishedAnswer } from "@/lib/guest-chat/published-answer";
import { createHash } from "node:crypto";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
async function admin() {
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return false;
  const { data } = await db
    .from("admin_users")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  return data ? user.id : false;
}
const json = (body: unknown, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function GET(req: NextRequest) {
  if (!(await admin())) return json({ error: "Staff access required." }, 403);
  const db = createServiceRoleClient(),
    p = req.nextUrl.searchParams;
  if (p.get("section") === "knowledge") {
    const result = await db
      .from("rpc_guest_information")
      .select("*")
      .order("category")
      .order("title");
    return result.error
      ? json({ error: "Could not load guest information." }, 503)
      : json({ items: result.data });
  }
  if (p.has("id")) {
    const result = await db
      .from("rpc_guest_chats")
      .select(
        "id,name,email,phone,created_at,ended_at,summary,follow_up,handled,messages",
      )
      .eq("id", p.get("id"))
      .maybeSingle();
    return result.error
      ? json({ error: "Could not load conversation." }, 503)
      : json({ item: result.data });
  }
  const page = Math.max(0, Math.floor(Number(p.get("page")) || 0));
  const result = await db
    .from("rpc_guest_chats")
    .select("id,name,created_at,ended_at,summary,follow_up,handled", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .range(page * 30, page * 30 + 29);
  return result.error
    ? json({ error: "Could not load conversations." }, 503)
    : json({ items: result.data, total: result.count });
}
export async function POST(req: NextRequest) {
  const staffId = await admin();
  if (!staffId) return json({ error: "Staff access required." }, 403);
  const db = createServiceRoleClient();
  const b = await req.json();
  if (b.action === "test") {
    const question = typeof b.question === "string" ? b.question.trim() : "";
    if (
      !question ||
      question.length > 1200 ||
      !Array.isArray(b.history) ||
      b.history.length > 10 ||
      !b.history.every(
        (m: unknown) =>
          m &&
          typeof m === "object" &&
          "role" in m &&
          (m.role === "assistant" || m.role === "guest") &&
          "text" in m &&
          typeof m.text === "string" &&
          m.text.length <= 1200,
      )
    ) {
      return json(
        { error: "Enter a question of up to 1,200 characters." },
        422,
      );
    }
    const budget = await db.rpc("rpc_chat_quota", {
      key_hash: createHash("sha256")
        .update("staff-test:" + staffId)
        .digest("hex"),
      maximum: 15,
      window_seconds: 60,
    });
    if (budget.error)
      return json({ error: "Test chat is temporarily unavailable." }, 503);
    if (!budget.data)
      return json(
        { error: "Please wait a minute before testing another answer." },
        429,
      );
    const history = b.history.map((m: ChatMessage) => ({
      role: m.role,
      text: m.text,
      turn: "",
    }));
    try {
      const reply = await publishedAnswer(db, question, history, {
        hasWhatsApp: false,
        requested: false,
      });
      return json({
        text: reply.text,
        source: reply.source,
        offer: reply.offer,
      });
    } catch {
      return json(
        { error: "Lisa could not load guest information. Please try again." },
        503,
      );
    }
  }
  if (b.action === "handled") {
    const { data, error } = await db
      .from("rpc_guest_chats")
      .update({ handled: true })
      .eq("id", b.id)
      .eq("follow_up", true)
      .select("id")
      .maybeSingle();
    return error || !data
      ? json({ error: "Could not update follow-up." }, 409)
      : json({ ok: true });
  }
  if (
    typeof b.title !== "string" ||
    !b.title.trim() ||
    b.title.length > 500 ||
    !categories.includes(b.category) ||
    typeof b.body !== "string" ||
    !b.body.trim() ||
    b.body.length > 150000 ||
    typeof b.published !== "boolean"
  )
    return json(
      { error: "Enter a title, category and guest information." },
      422,
    );
  const record = {
    title: b.title.trim(),
    category: b.category,
    body: b.body.trim(),
    published: b.published,
    staff_edited: true,
    updated_at: new Date().toISOString(),
    expires_at: b.expires_at || null,
  };
  const table = db.from("rpc_guest_information");
  const { data, error } = await (
    b.id
      ? table.update(record).eq("id", b.id).eq("updated_at", b.updated_at)
      : table.insert(record)
  )
    .select("id")
    .maybeSingle();
  return error || !data
    ? json({ error: "Could not save. Reload to check for a newer edit." }, 409)
    : json({ ok: true });
}
