import { NextRequest, NextResponse } from "next/server";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import { brandCategories, isBrand } from "@/lib/guest-chat/brands";
import { prepareConversation } from "@/lib/guest-chat/contact";
import type { ChatMessage } from "@/lib/guest-chat/types";
import { brandAnswer, venueForBrand } from "@/lib/guest-chat/published-answer";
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
    const brand = p.get("brand");
    if (!isBrand(brand)) return json({ error: "Select a brand." }, 422);
    const query =
      brand === "hotel"
        ? db.from("rpc_guest_information").select("*")
        : db.from("rpc_venue_information").select("*").eq("brand", brand);
    const result = await query.order("category").order("title");
    return result.error
      ? json({ error: "Could not load guest information." }, 503)
      : json({ items: result.data.map((item) => ({ ...item, brand })) });
  }
  if (p.has("id")) {
    const result = await db
      .from("rpc_guest_chats")
      .select(
        "id,name,email,phone,created_at,ended_at,summary,follow_up,handled,messages,chat_channel,chatwoot_conversation_id",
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
    .select(
      "id,name,created_at,ended_at,summary,follow_up,handled,chat_channel,chatwoot_conversation_id",
      {
        count: "exact",
      },
    )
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
  const brand = b.brand;
  if (b.action !== "handled" && !isBrand(brand))
    return json({ error: "Select a brand." }, 422);
  if (b.action === "test" && isBrand(brand)) {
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
      const reply = await brandAnswer(
        db,
        venueForBrand(brand),
        prepareConversation(history, question),
      );
      return json({
        text: reply.text,
        source: "source" in reply ? reply.source : "",
        offer: reply.offer,
      });
    } catch {
      return json(
        {
          error:
            "Siriya (New) could not load guest information. Please try again.",
        },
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
    !isBrand(brand) ||
    typeof b.title !== "string" ||
    !b.title.trim() ||
    b.title.length > 500 ||
    !brandCategories[brand].includes(b.category) ||
    typeof b.body !== "string" ||
    !b.body.trim() ||
    b.body.length > (brand === "hotel" ? 150000 : 6000) ||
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
    ...(brand === "hotel" ? { staff_edited: true } : { brand }),
    updated_at: new Date().toISOString(),
    expires_at: b.expires_at || null,
  };
  const table = db.from(
    brand === "hotel" ? "rpc_guest_information" : "rpc_venue_information",
  );
  const change = b.id
    ? table.update(record).eq("id", b.id).eq("updated_at", b.updated_at)
    : table.insert(record);
  if (b.id && brand !== "hotel") change.eq("brand", brand);
  const { data, error } = await change.select("id").maybeSingle();
  return error || !data
    ? json({ error: "Could not save. Reload to check for a newer edit." }, 409)
    : json({ ok: true });
}
