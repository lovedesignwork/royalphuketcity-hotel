"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { CaretDown, Check } from "@phosphor-icons/react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { getLanguageTag, languageLabels, localeNames, locales, LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";
import { localizeHref } from "@/lib/i18n/path";

const flagCodes: Record<Locale, string> = {
  en: "gb",
  th: "th",
  ru: "ru",
  ar: "sa",
  hi: "in",
  ja: "jp",
  ko: "kr",
  zh: "cn",
};

function LanguageFlag({ locale, className = "" }: { locale: Locale; className?: string }) {
  return (
    <Image
      src={`/images/language-flags/${flagCodes[locale]}.png`}
      alt=""
      width={20}
      height={14}
      unoptimized
      className={`shrink-0 object-contain drop-shadow-[0_0_1px_#0004] ${className}`}
    />
  );
}

export default function LanguageSwitcher({
  compact = false,
  align = "end",
}: {
  compact?: boolean;
  align?: "start" | "end";
}) {
  const { locale } = useLocale();
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [suffix, setSuffix] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  return (
    <div
      ref={root}
      className="relative shrink-0"
      dir="ltr"
      translate="no"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          trigger.current?.focus();
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        ref={trigger}
        aria-label={`${languageLabels[locale]} · ${localeNames[locale]}`}
        aria-expanded={open}
        aria-controls={listId}
        className={`inline-flex items-center whitespace-nowrap text-[#705c42] hover:text-[#493822] focus-visible:outline focus-visible:outline-offset-2 ${compact ? "min-h-11 gap-1 px-1 text-[12px]" : "min-h-10 gap-1.5 px-2 text-[13px]"}`}
        onClick={() => {
          setSuffix(window.location.search + window.location.hash);
          setOpen(!open);
        }}
      >
        <LanguageFlag locale={locale} className={compact ? "hidden w-4 min-[375px]:block" : "w-[17px]"} />
        <span lang={getLanguageTag(locale)} dir="auto">{localeNames[locale]}</span>
        <CaretDown size={10} aria-hidden="true" />
      </button>
      <nav
        aria-label={languageLabels[locale]}
        id={listId}
        hidden={!open}
        className={`absolute top-full z-50 mt-1 w-44 border border-[#e8e5e0] bg-white p-1 shadow-[0_8px_24px_rgba(55,42,24,0.14)] ${align === "start" ? "left-0" : "right-0"}`}
      >
        <ul>
          {locales.map((option) => (
            <li key={option}>
              <a
                href={localizeHref(pathname + suffix, option)}
                lang={getLanguageTag(option)}
                hrefLang={getLanguageTag(option)}
                aria-current={option === locale ? "true" : undefined}
                onClick={() => {
                  document.cookie = `${LOCALE_COOKIE}=${option}; path=/; max-age=31536000; samesite=lax`;
                }}
                className="flex min-h-10 items-center justify-between gap-2 px-3 text-[14px] text-[#28231d] hover:bg-[#f4f0ea] focus-visible:outline focus-visible:outline-[#8b7355] aria-[current=true]:bg-[#f4f0ea] aria-[current=true]:text-[#705c42]"
              >
                <span className="flex items-center gap-2.5">
                  <LanguageFlag locale={option} />
                  <span dir="auto">{localeNames[option]}</span>
                </span>
                {option === locale && <Check size={14} aria-hidden="true" />}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
