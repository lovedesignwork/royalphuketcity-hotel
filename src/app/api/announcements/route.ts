import { NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";
import { isLocale } from "@/lib/i18n/config";
import { getTranslator } from "@/lib/i18n/server-copy";

export async function GET(request: Request) {
  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      console.log("Supabase client not available");
      return NextResponse.json({ announcements: [] });
    }

    // First, get all active announcements
    const { data, error } = await supabase
      .from("announcements")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching active announcement:", error);
      return NextResponse.json({ announcements: [] });
    }

    if (!data || data.length === 0) {
      return NextResponse.json({ announcements: [] });
    }

    // Filter by date in JavaScript (simpler than complex Supabase queries)
    const now = new Date();
    const validAnnouncements = data.filter((announcement) => {
      if (process.env.NODE_ENV === "development" && announcement.id === process.env.PREVIEW_HIDDEN_ANNOUNCEMENT_ID) {
        return false;
      }
      const startDate = announcement.start_date ? new Date(announcement.start_date) : null;
      const endDate = announcement.end_date ? new Date(announcement.end_date) : null;

      // Check start date (if set, must be in the past or now)
      if (startDate && startDate > now) {
        return false;
      }

      // Check end date (if set, must be in the future or now)
      if (endDate && endDate < now) {
        return false;
      }

      return true;
    });

    const announcements = validAnnouncements.slice(0, 2);
    const locale = new URL(request.url).searchParams.get("locale");
    if (!isLocale(locale) || locale === "en") return NextResponse.json({ announcements });

    const translate = await getTranslator(locale);
    const localize = (text: unknown) => typeof text === "string" ? translate(text) : text;
    return NextResponse.json({ announcements: announcements.map((item) => ({
      ...item,
      title: localize(item.title),
      subtitle: localize(item.subtitle),
      description: localize(item.description),
      image_alt: localize(item.image_alt),
      button_text: localize(item.button_text),
    })) });
  } catch (error) {
    console.error("Error in announcements API:", error);
    return NextResponse.json({ announcements: [] });
  }
}
