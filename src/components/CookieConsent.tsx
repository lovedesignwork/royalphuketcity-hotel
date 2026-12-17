"use client";

import ClientCopy from "@/components/i18n/ClientCopy";
import { useEffect, useState } from "react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import LocaleLink from "@/components/i18n/LocaleLink";
import { COOKIE_CONSENT_EVENT, COOKIE_CONSENT_KEY } from "@/lib/cookie-consent";

export default function CookieConsent({ aboveTabBar = false }: { aboveTabBar?: boolean }) {
  const { t } = useLocale();
  const [visible, setVisible] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const choice = localStorage.getItem(COOKIE_CONSENT_KEY);
      if (!choice) {
        const t = setTimeout(() => setVisible(true), 600);
        return () => clearTimeout(t);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  const handleChoice = (choice: "accepted" | "declined") => {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, choice);
      localStorage.setItem(`${COOKIE_CONSENT_KEY}-at`, new Date().toISOString());
    } catch {
    }
    window.dispatchEvent(new Event(COOKIE_CONSENT_EVENT));
    setVisible(false);
  };

  if (!mounted || !visible) return null;

  return (
    <ClientCopy><>
      {/* Mobile: Fixed bottom bar */}
      <div
        data-cookie-consent-panel
        role="dialog"
        aria-live="polite"
        aria-label={t.cookie.aria}
        className={`md:hidden fixed inset-x-0 z-[9998] animate-cookie-slide-up ${
          aboveTabBar
            ? "bottom-[calc(var(--m-tab-height)+env(safe-area-inset-bottom,0px))]"
            : "bottom-0"
        }`}
      >
        <div className="bg-[#1a1a1a] text-white px-4 py-3 safe-area-pb">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <svg
                className="w-5 h-5 text-[#C4A777] flex-shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.6}
                  d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5z"
                />
                <circle cx="9" cy="13" r="0.9" fill="currentColor" />
                <circle cx="14" cy="16" r="0.9" fill="currentColor" />
                <circle cx="15" cy="10" r="0.9" fill="currentColor" />
              </svg>
              <p className="text-xs text-white/90 leading-tight">
                {t.cookie.mobile}{" "}
                <LocaleLink
                  href="/cookie-policy"
                  className="underline text-[#C4A777]"
                >
                  {t.cookie.policy}
                </LocaleLink>
              </p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => handleChoice("declined")}
                className="text-xs text-white/60 hover:text-white px-2 py-1.5 transition-colors"
              >
                {t.cookie.decline}
              </button>
              <button
                type="button"
                onClick={() => handleChoice("accepted")}
                className="text-xs font-medium bg-[#C4A777] text-[#1a1a1a] px-4 py-1.5 rounded-full hover:bg-[#d4b787] transition-colors"
              >
                {t.cookie.accept}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop: Floating card */}
      <div
        data-cookie-consent-panel
        role="dialog"
        aria-live="polite"
        aria-label={t.cookie.aria}
        className="hidden md:block fixed left-6 bottom-6 max-w-md z-[9998] animate-cookie-in"
      >
        <div className="bg-white border border-black/10 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.25)] p-6">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-8 h-8 flex-shrink-0 rounded-full bg-[#8B7355]/10 flex items-center justify-center">
              <svg
                className="w-4 h-4 text-[#8B7355]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.6}
                  d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5z"
                />
                <circle cx="9" cy="13" r="0.9" fill="currentColor" />
                <circle cx="14" cy="16" r="0.9" fill="currentColor" />
                <circle cx="15" cy="10" r="0.9" fill="currentColor" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-sm leading-relaxed text-[--color-text-primary]">
                {t.cookie.desktop}{" "}
                <LocaleLink
                  href="/cookie-policy"
                  className="underline decoration-[#8B7355]/40 underline-offset-2 hover:text-[#8B7355] transition-colors"
                >
                  {t.cookie.policy}
                </LocaleLink>
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => handleChoice("declined")}
              className="text-xs tracking-wide uppercase text-[--color-text-secondary] hover:text-[--color-text-primary] px-3 py-2 transition-colors"
            >
              {t.cookie.decline}
            </button>
            <button
              type="button"
              onClick={() => handleChoice("accepted")}
              className="text-xs tracking-wide uppercase bg-[#8B7355] text-white px-5 py-2.5 hover:bg-[#7a6548] transition-colors"
            >
              {t.cookie.accept}
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes cookieIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes cookieSlideUp {
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }
        :global(.animate-cookie-in) {
          animation: cookieIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        :global(.animate-cookie-slide-up) {
          animation: cookieSlideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .safe-area-pb {
          padding-bottom: max(12px, env(safe-area-inset-bottom));
        }
      `}</style>
    </></ClientCopy>
  );
}
