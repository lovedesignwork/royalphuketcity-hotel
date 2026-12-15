import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { isLocale, LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";
import { getPathLocale, isProtectedPath, localizeHref, shouldSkipLocale, stripLocalePrefix } from "@/lib/i18n/path";
import { isIndexableLocale, isThaiIndexablePath } from "@/lib/seo-indexing";
import {
  isMobileAppAlias,
  isMobileAppPath,
  isMobileHost,
  shouldSkipMobileRewrite,
} from "@/lib/mobile";

function applyHeaders(
  request: NextRequest,
  extras: Record<string, string>
) {
  const headers = new Headers(request.headers);
  for (const [key, value] of Object.entries(extras)) {
    headers.set(key, value);
  }
  return headers;
}

function applyLocaleHeaders(
  request: NextRequest,
  locale: Locale,
  innerPath: string
) {
  return applyHeaders(request, {
    "x-locale": locale,
    "x-pathname": innerPath,
  });
}

function rejectAdminRequest(
  message: string,
  status: 401 | 403,
  sessionResponse: NextResponse
) {
  const response = NextResponse.json({ error: message }, { status });
  // Preserve session cookies, never the internal x-middleware-next header.
  // Copying that header onto an error response executes the protected handler.
  for (const cookie of sessionResponse.cookies.getAll()) {
    response.cookies.set(cookie);
  }
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get("host") || "";
  const mobileHost = isMobileHost(host);
  const innerPath = stripLocalePrefix(pathname);
  const prefixed = innerPath !== pathname;
  const locale = getPathLocale(pathname);
  if (prefixed) {
    let decodedInner: string;
    try {
      decodedInner = decodeURIComponent(innerPath);
    } catch {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    // API and other protected paths must go through their original middleware.
    if (/^\/api(?:\/|$)/i.test(decodedInner) || /%(?:2f|5c|2e|25)/i.test(innerPath)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    if (isProtectedPath(decodedInner)) {
      const destination = new URL(
        `${decodedInner}${request.nextUrl.search}`,
        mobileHost ? "https://royalphuketcity.com" : request.url
      );
      return NextResponse.redirect(destination, 308);
    }
  }

  const isInternalReport = pathname === "/internalreport";
  const isAdminPage = isInternalReport || pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdminApi = pathname === "/api/admin" || pathname.startsWith("/api/admin/");
  const isLoginPage = pathname === "/admin/login";
  const isLogoutApi = pathname === "/api/admin/auth/logout";

  if (mobileHost && (isAdminPage || isAdminApi)) {
    const dest = new URL(
      `${pathname}${request.nextUrl.search}`,
      "https://royalphuketcity.com"
    );
    return NextResponse.redirect(dest);
  }

  if (!isAdminPage && !isAdminApi && !shouldSkipLocale(innerPath)) {
    const localeCookie = request.cookies.get(LOCALE_COOKIE)?.value;
    // Keep the English hreflang target stable for visitors with a language cookie.
    if (!prefixed && !isThaiIndexablePath(pathname) && isLocale(localeCookie) && localeCookie !== "en" &&
        (request.method === "GET" || request.method === "HEAD")) {
      const url = request.nextUrl.clone();
      url.pathname = localizeHref(pathname, localeCookie);
      const response = NextResponse.redirect(url);
      response.headers.set("Cache-Control", "private, no-store");
      return response;
    }

    const isApp = isMobileAppPath(innerPath) ||
      (mobileHost ? !shouldSkipMobileRewrite(innerPath) : isMobileAppAlias(innerPath));
    const destPath = isApp && !isMobileAppPath(innerPath)
      ? innerPath === "/" ? "/m" : `/m${innerPath}`
      : innerPath;
    const headers = applyLocaleHeaders(request, locale, destPath);
    if (isApp) {
      headers.set("x-mobile-app", "1");
      if (mobileHost) headers.set("x-mobile-host", "1");
    }
    if (destPath !== pathname) {
      const url = request.nextUrl.clone();
      url.pathname = destPath;
      const response = NextResponse.rewrite(url, { request: { headers } });
      if (prefixed) {
        if (locale === "en" || mobileHost || isApp || !isIndexableLocale(locale, innerPath)) {
          response.headers.set("X-Robots-Tag", "noindex, follow");
        }
        if (request.headers.get("sec-fetch-dest") === "document") {
          response.cookies.set(LOCALE_COOKIE, locale, {
            path: "/",
            maxAge: 60 * 60 * 24 * 365,
            sameSite: "lax",
          });
        }
      }
      return response;
    }

    return NextResponse.next({ request: { headers } });
  }

  if (!isAdminPage && !isAdminApi) {
    return NextResponse.next();
  }

  const { response, supabase, user } = await updateSession(request);

  if (isLoginPage) {
    if (user) {
      const { data: adminRow } = await supabase
        .from("admin_users")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();

      if (adminRow) {
        const from = request.nextUrl.searchParams.get("from");
        return NextResponse.redirect(new URL(from === "/internalreport" ? from : "/admin", request.url));
      }
    }
    return response;
  }

  if (isLogoutApi) {
    return response;
  }

  if (!user) {
    if (isAdminApi) {
      return rejectAdminRequest("Unauthorized", 401, response);
    }
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("from", pathname);
    return NextResponse.redirect(url);
  }

  const { data: adminRow, error } = await supabase
    .from("admin_users")
    .select("id, role")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !adminRow) {
    await supabase.auth.signOut();

    if (isAdminApi) {
      return rejectAdminRequest("Forbidden — not an admin", 403, response);
    }
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("error", "not-admin");
    return NextResponse.redirect(url);
  }

  if (isInternalReport) response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
