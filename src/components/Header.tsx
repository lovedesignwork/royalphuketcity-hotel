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
  const navClass = `flex items-center gap-0.5 whitespace-nowrap font-medium text-gray-700 hover:text-[#8b7355] transition-colors ${english
    ? "text-[9px] xl:text-[11px] tracking-[0.1em] xl:tracking-[0.12em] uppercase"
    : "text-[11px] xl:text-[13px]"}`;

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
        <div className="hidden lg:block">
          <div className="container mx-auto px-6">
            <div className="grid min-h-14 grid-cols-[1fr_auto_1fr] items-center gap-4" dir="ltr">
            <LocaleLink href="/" className="justify-self-start">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo.svg"
                alt="Royal Phuket City Hotel"
                width={842}
                height={340}
                style={{ aspectRatio: "841.79 / 340.19" }}
                className="h-12 w-auto"
              />
            </LocaleLink>

              <span
                dir="auto"
                className={`text-center text-gray-500 ${english ? "text-[9px] tracking-[0.15em] uppercase" : "text-[11px]"}`}
              >
                {t.header.location}
              </span>
              <div className="relative z-10 flex items-center gap-2 justify-self-end">
                <LanguageSwitcher />
                {reserve(`min-h-9 px-4 ${english ? "text-[10px] tracking-[0.12em] uppercase" : "text-[13px]"}`)}
              </div>
            </div>

            <div className="flex items-center justify-center pb-2">
              <div className="flex flex-col items-center mx-auto">
                <div className="w-full h-px bg-[#8b7355] mb-2" />
                <nav aria-label="Main navigation" className="flex items-center justify-center gap-2 lg:gap-3 xl:gap-5">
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
            </div>
          </div>
        </div>

        <div className="lg:hidden">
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
