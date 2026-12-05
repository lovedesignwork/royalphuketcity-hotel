"use client";

import ClientCopy from "@/components/i18n/ClientCopy";
import { useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { EXTERNAL_LINKS } from "@/lib/constants";
import { getNavLinks } from "@/lib/i18n/nav";
import { useLocale } from "@/components/i18n/LocaleProvider";
import LocaleLink from "@/components/i18n/LocaleLink";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import MobileMenu from "./MobileMenu";

export default function Header() {
  const { locale, t } = useLocale();
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const closeMobileMenu = useCallback(() => setIsMobileMenuOpen(false), []);
  const nav = getNavLinks(t);
  const allNavLinks = [...nav.left, ...nav.right];
  const english = locale === "en";
  const navClass = `flex min-h-[30px] items-center gap-0.5 whitespace-nowrap font-medium leading-tight text-gray-700 hover:text-[#8b7355] transition-colors ${english
    ? "text-[9px] xl:text-[10px] tracking-[0.08em] xl:tracking-[0.1em] uppercase"
    : "text-[10px] xl:text-[11px] 2xl:text-[12px]"}`;

  function reserve(className: string) {
    return (
      <a
        href={EXTERNAL_LINKS.booking}
        target="_blank"
        rel="noopener noreferrer"
        dir="auto"
        className={`inline-flex items-center justify-center whitespace-nowrap bg-[#8b7355] text-white font-medium transition-colors hover:bg-[#705c42] ${className}`}
      >
        {t.header.reserve}
      </a>
    );
  }

  return (
    <ClientCopy><>
      <header className="bg-white w-full z-50 sticky top-0 border-b border-gray-200 shadow-[0_3px_12px_rgba(0,0,0,0.05)]">
        <div className="mx-auto hidden w-full max-w-[1536px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 px-4 min-[1120px]:grid xl:gap-x-6 xl:px-6" dir="ltr">
          <LocaleLink href="/" className="justify-self-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo.svg"
              alt="Royal Phuket City Hotel"
              width={842}
              height={340}
              style={{ aspectRatio: "841.79 / 340.19" }}
              className="h-8 w-auto xl:h-9"
            />
          </LocaleLink>

          <div className="min-w-0">
            <div className="flex min-h-8 items-center justify-center px-2">
              <span
                dir="auto"
                className={`text-center leading-tight text-gray-500 ${english ? "text-[9px] tracking-[0.13em] uppercase" : "text-[10px]"}`}
              >
                {t.header.location}
              </span>
            </div>
            <nav
              aria-label="Main navigation"
              dir={locale === "ar" ? "rtl" : "ltr"}
              className="mx-auto flex min-h-8 w-fit max-w-full flex-wrap items-center justify-center gap-x-2 border-t border-[#ded5c8] xl:gap-x-2.5 2xl:gap-x-4"
            >
              {allNavLinks.map((link) => {
                const hasDropdown = "dropdown" in link && link.dropdown;
                return (
                  <div
                    key={link.label}
                    className="relative"
                    onMouseEnter={() => hasDropdown && setActiveDropdown(link.label)}
                    onMouseLeave={() => setActiveDropdown(null)}
                    onFocus={() => hasDropdown && setActiveDropdown(link.label)}
                    onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setActiveDropdown(null); }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        event.currentTarget.querySelector<HTMLElement>("button, a")?.focus();
                        setActiveDropdown(null);
                      }
                    }}
                  >
                    {link.href === "#" ? (
                      <button type="button" aria-expanded={activeDropdown === link.label} onClick={() => setActiveDropdown(link.label)} className={navClass}>
                        {link.label}
                        {hasDropdown && (
                          <svg className="w-2 h-2 xl:w-2.5 xl:h-2.5 ml-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        )}
                      </button>
                    ) : (
                      <LocaleLink href={link.href} className={navClass} aria-expanded={hasDropdown ? activeDropdown === link.label : undefined}>
                        {link.label}
                        {hasDropdown && (
                          <svg className="w-2 h-2 xl:w-2.5 xl:h-2.5 ml-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        )}
                      </LocaleLink>
                    )}

                    {hasDropdown && (
                      <AnimatePresence>
                        {activeDropdown === link.label && (
                          <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 8 }}
                            transition={{ duration: 0.15 }}
                            className="absolute top-full start-0 w-56 bg-white shadow-lg border border-gray-100 z-50"
                          >
                            <div className="py-1">
                              {link.dropdown.map((item) => (
                                <LocaleLink
                                  key={item.href}
                                  href={item.href}
                                  className={
                                    !english
                                      ? "block px-4 py-2.5 text-[13px] font-medium text-gray-700 hover:bg-gray-50 hover:text-[#8b7355] transition-colors"
                                      : "block px-4 py-2.5 text-[10px] tracking-[0.12em] uppercase font-medium text-gray-700 hover:bg-gray-50 hover:text-[#8b7355] transition-colors"
                                  }
                                >
                                  {item.label}
                                </LocaleLink>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          <div className="relative z-10 flex items-center gap-1 justify-self-end xl:gap-2">
            <LanguageSwitcher />
            {reserve(`min-h-9 px-3 xl:px-4 ${english ? "text-[10px] tracking-[0.1em] uppercase" : "text-[12px]"}`)}
          </div>
        </div>

        <div className="min-[1120px]:hidden">
          <div className="container mx-auto px-2 min-[375px]:px-3 sm:px-4">
            <div className="flex items-center justify-between gap-1 h-16" dir="ltr">
              <LocaleLink href="/" className="flex-shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo.svg"
                  alt="Royal Phuket City Hotel"
                  width={842}
                  height={340}
                  style={{ aspectRatio: "841.79 / 340.19" }}
                  className="h-[23px] w-auto min-[375px]:h-8 sm:h-10"
                />
              </LocaleLink>
              <div className="flex items-center gap-1">
                <LanguageSwitcher compact align="start" />
                {reserve("min-h-9 px-1.5 text-[10px] min-[375px]:px-2 min-[375px]:text-[11px] sm:px-3 sm:text-xs")}
                <button
                  onClick={() => setIsMobileMenuOpen(true)}
                  className="p-1.5 text-gray-700 min-h-11 min-w-9 min-[375px]:min-w-11"
                  aria-label={t.header.openMenu}
                  aria-expanded={isMobileMenuOpen}
                  aria-controls="mobile-navigation"
                >
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M4 6h16M4 12h16M4 18h16"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={closeMobileMenu}
      />
    </></ClientCopy>
  );
}
