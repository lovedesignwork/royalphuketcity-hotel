import { defaultLocale, isLocale, type Locale } from "./config";

const PROTECTED = /^\/(?:admin|api|internalreport)(?:\/|$)/i;

export function getPathLocale(pathname: string): Locale {
  const segment = pathname.split("/", 2)[1];
  return isLocale(segment) ? segment : defaultLocale;
}

export function stripLocalePrefix(pathname: string): string {
  const segment = pathname.split("/", 2)[1];
  return isLocale(segment) ? pathname.slice(segment.length + 1) || "/" : pathname;
}

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED.test(pathname);
}

export function shouldSkipLocale(pathname: string): boolean {
  return isProtectedPath(pathname) ||
    /^\/(?:_next|images|translations)(?:\/|$)/i.test(pathname) ||
    /\.[a-z0-9]+$/i.test(pathname);
}

export function localizeHref(href: string, locale: Locale): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const suffixIndex = href.search(/[?#]/);
  const pathname = suffixIndex === -1 ? href : href.slice(0, suffixIndex);
  const suffix = suffixIndex === -1 ? "" : href.slice(suffixIndex);
  const inner = stripLocalePrefix(pathname);
  if (shouldSkipLocale(inner)) return href;
  if (locale === defaultLocale) return inner + suffix;
  return `/${locale}${inner === "/" ? "" : inner}${suffix}`;
}
