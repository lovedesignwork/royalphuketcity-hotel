"use client";

import WebsiteChat from "@/components/WebsiteChat";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { guestChatEnabled } from "@/lib/guest-chat/enabled";
import { usePathname } from "next/navigation";
import { isMobileAppAlias, isMobileAppPath, isMobileHost } from "@/lib/mobile";
import { stripLocalePrefix } from "@/lib/i18n/path";

function hideDesktopChrome(pathname: string): boolean {
  // Admin has its own navigation and main landmark. Keep the public site's
  // hidden links out of the keyboard order and accessibility tree.
  if (pathname === "/internalreport" || pathname === "/admin" || pathname.startsWith("/admin/")) return true;
  if (isMobileAppPath(pathname) || isMobileAppAlias(pathname)) return true;
  if (typeof window !== "undefined" && isMobileHost(window.location.host)) {
    return true;
  }
  return false;
}

export default function DesktopSiteChrome({
  children,
  header,
  footer,
  cookie,
}: {
  children: React.ReactNode;
  header: React.ReactNode | null;
  footer: React.ReactNode | null;
  cookie: React.ReactNode | null;
}) {
  const pathname = usePathname();
  const { locale } = useLocale();

  if (hideDesktopChrome(stripLocalePrefix(pathname))) {
    return <>{children}</>;
  }

  return (
    <>
      {header}
      <main>{children}</main>
      {footer}
      {cookie}
      {guestChatEnabled && <WebsiteChat thai={locale === "th"} />}
    </>
  );
}
