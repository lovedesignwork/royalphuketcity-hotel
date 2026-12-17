import "server-only";
import type { createServiceRoleClient } from "@/lib/supabase/server";
import { answer } from "./answer";
import type { ChatMessage } from "./types";

export async function publishedAnswer(
  db: ReturnType<typeof createServiceRoleClient>,
  question: string,
  history: ChatMessage[],
  contact: { hasWhatsApp: boolean; requested: boolean; contacts?: string[] },
) {
  const { data, error } = await db
    .from("rpc_guest_information")
    .select("id,title,category,body,source,staff_edited")
    .eq("published", true)
    .or("expires_at.is.null,expires_at.gt." + new Date().toISOString())
    .limit(1000);
  if (error) throw Error("Knowledge unavailable");
  return answer(question, history, data ?? [], contact);
}
