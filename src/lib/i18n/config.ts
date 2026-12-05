export const locales = ["en", "th", "ru", "ar", "hi", "ja", "ko", "zh"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export const LOCALE_COOKIE = "rpc_locale";

export const localeNames: Record<Locale, string> = {
  en: "English",
  th: "ไทย",
  ru: "Русский",
  ar: "العربية",
  hi: "हिन्दी",
  ja: "日本語",
  ko: "한국어",
  zh: "简体中文",
};

export const languageLabels: Record<Locale, string> = {
  en: "Language",
  th: "ภาษา",
  ru: "Язык",
  ar: "اللغة",
  hi: "भाषा",
  ja: "言語",
  ko: "언어",
  zh: "语言",
};

export const openGraphLocales: Record<Locale, string> = {
  en: "en_US",
  th: "th_TH",
  ru: "ru_RU",
  ar: "ar_SA",
  hi: "hi_IN",
  ja: "ja_JP",
  ko: "ko_KR",
  zh: "zh_CN",
};

export function getLanguageTag(locale: Locale): string {
  return locale === "zh" ? "zh-Hans" : locale;
}

export function isLocale(value: string | null | undefined): value is Locale {
  return locales.some((locale) => locale === value);
}
