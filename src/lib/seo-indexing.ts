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

const thaiVenuePaths = new Set<string>(THAI_VENUE_PATHS);

export function isThaiVenuePath(pathname: string): boolean {
  return thaiVenuePaths.has(pathname.replace(/\/$/, ""));
}

export function isIndexableLocale(locale: Locale, pathname: string): boolean {
  return locale === "en" || (locale === "th" && isThaiVenuePath(pathname));
}
