"use client";

import { createContext, useContext, useMemo } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/messages";
import { createTranslator, type Catalog, type TranslateText } from "@/lib/i18n/copy";

type LocaleContextValue = {
  locale: Locale;
  t: Dictionary;
  copy: TranslateText | null;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({
  locale,
  dictionary,
  catalog,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary;
  catalog: Catalog;
  children: React.ReactNode;
}) {
  const value = useMemo(() => ({
    locale,
    t: dictionary,
    copy: locale === "en" ? null : createTranslator(catalog),
  }), [catalog, dictionary, locale]);
  return (
    <LocaleContext.Provider value={value}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useCopy() {
  return useContext(LocaleContext)?.copy ?? null;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used within LocaleProvider");
  }
  return context;
}
