import type { Locale } from "./i18n/config";

export const THAI_VENUE_PATHS = [
  "/wedding-venues",
  "/wedding-venues/engagement-ceremony",
  "/wedding-venues/thai-wedding",
  "/wedding-venues/chinese-wedding",
  "/wedding-venues/muslim-wedding",
  "/wedding-venues/western-wedding",
  "/wedding-venues/lgbtq-wedding",
  "/meeting-events",
  "/meeting-events/corporate-conference",
  "/meeting-events/seminar-workshop",
  "/meeting-events/product-launch",
  "/meeting-events/gala-dinner-award",
  "/meeting-events/stand-up-comedy",
  "/meeting-events/religious-ceremony",
  "/meeting-events/exhibition-trade-show",
  "/meeting-events/concert-live-performance",
  "/meeting-events/company-party-celebration",
  "/meeting-events/government-meeting",
  "/meeting-events/talk-show-panel",
  "/meeting-events/graduation-ceremony",
  "/meeting-events/team-building",
] as const;

export const THAI_GUEST_PATHS = [
  "/rooms-suites",
  "/dining",
  "/twist-rooftop-restaurant-bar",
  "/yan-long-chinese-restaurant",
  "/facilities",
] as const;

export const THAI_INDEXABLE_PATHS = ["/", ...THAI_GUEST_PATHS, ...THAI_VENUE_PATHS] as const;
const thaiPaths = new Set<string>(THAI_INDEXABLE_PATHS);

export function isThaiIndexablePath(pathname: string): boolean {
  return thaiPaths.has(pathname === "/" ? pathname : pathname.replace(/\/$/, ""));
}

export function isIndexableLocale(locale: Locale, pathname: string): boolean {
  return locale === "en" || (locale === "th" && isThaiIndexablePath(pathname));
}
