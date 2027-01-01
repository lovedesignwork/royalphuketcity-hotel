import "server-only";
import { inboxes, venueAnswer, type Venue } from "./venues";
import type { Brand } from "./brands";
import type { prepareConversation } from "./contact";
import type { createServiceRoleClient } from "@/lib/supabase/server";
import { answer, candidates, type ContactOptions } from "./answer";
import type { ChatMessage } from "./types";

export async function publishedAnswer(
  db: ReturnType<typeof createServiceRoleClient>,
  question: string,
  history: ChatMessage[],
  contact: ContactOptions,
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

export function venueForBrand(brand: Brand) {
  const venue = Object.values(inboxes).find(
    (v) => v.brand === brand && !("channel" in v),
  );
  if (!venue) throw Error("Unknown brand");
  return venue;
}

// Live events use the verified inbox. The protected test screen selects the same branch.
export async function brandAnswer(
  db: ReturnType<typeof createServiceRoleClient>,
  venue: Venue,
  prepared: ReturnType<typeof prepareConversation>,
  requested = false,
) {
  if (venue.brand === "hotel")
    return publishedAnswer(db, prepared.question, prepared.history, {
      knownContact: prepared.knownContact,
      hasWhatsApp: !!prepared.knownContact.WhatsApp,
      requested,
      contacts: prepared.contacts.map((c) => c.channel),
    });
  const { data, error } = await db
    .from("rpc_venue_information")
    .select("title,category,body")
    .eq("brand", venue.brand)
    .eq("published", true)
    .or("expires_at.is.null,expires_at.gt." + new Date().toISOString())
    .order("updated_at", { ascending: false })
    .limit(1000);
  if (error) throw Error("Venue knowledge unavailable");
  const entries: { title: string; category: string; body: string }[] =
    data ?? [];
  // Include small collections in full for bilingual questions. Bound large collections
  // by selecting relevant passages plus recent updates.
  let updates = entries;
  if (JSON.stringify(entries).length > 24000) {
    const query = [
      ...prepared.history
        .filter((m) => m.role === "guest")
        .slice(-2)
        .map((m) => m.text),
      prepared.question,
    ].join(" ");
    const hits = candidates(
      query,
      entries.map((e, i) => ({ ...e, staff_edited: true, source: String(i) })),
    );
    const ids = [
      ...new Set([
        ...hits.map((h) => Number(h.source)),
        ...entries.slice(0, 12).map((_, i) => i),
      ]),
    ];
    let budget = 24000;
    updates = ids
      .filter((i) => {
        const size = JSON.stringify(entries[i]).length;
        if (size > budget) return false;
        budget -= size;
        return true;
      })
      .sort((a, b) => a - b)
      .map((i) => entries[i]);
  }
  return venueAnswer(venue, prepared, requested, updates);
}
