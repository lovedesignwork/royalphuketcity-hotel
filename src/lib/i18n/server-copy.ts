import "server-only";
import { cache } from "react";
import { getLocale } from "./get-locale";
import { createTranslator, type Catalog } from "./copy";
import { translationOverrides } from "./translation-overrides";
import type { Locale } from "./config";

const translators = new Map<Locale, Promise<ReturnType<typeof createTranslator>>>();
const unchanged = (text: string) => text;

export function getTranslator(locale: Locale): Promise<ReturnType<typeof createTranslator>> {
  if (locale === "en") return Promise.resolve(unchanged);
  const existing = translators.get(locale);
  if (existing) return existing;

  const loading = import(`./catalogs/${locale}.json`).then(({ default: catalog }: { default: Catalog }) =>
    createTranslator({ ...catalog, ...translationOverrides[locale] })
  ).catch((error: unknown) => {
    translators.delete(locale);
    throw error;
  });
  translators.set(locale, loading);
  return loading;
}

export const getPageTranslator = cache(async () => {
  const locale = await getLocale();
  return locale === "en" ? null : getTranslator(locale);
});

export async function getClientCatalog(locale: Locale): Promise<Catalog> {
  if (locale === "en") return {};
  const { default: catalog } = await import(`./client-catalogs/${locale}.json`);
  return { ...catalog, ...translationOverrides[locale] };
}
