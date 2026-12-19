import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale } from "@/i18n/config";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/**
 * 1. Clean URLs, cookie-driven locale: `/product/x` is served internally from
 *    `/ar/product/x` or `/en/product/x`. The locale lives in the route segment
 *    (not in `cookies()`), so pages stay ISR-friendly and `<html lang dir>` is
 *    right in the first byte — no direction flash.
 * 2. `/admin/*` and `/api/admin/*`: refresh the Supabase session and send
 *    signed-out visitors to /admin/login. Admin rights (admin_users) are
 *    checked again in the admin layout and every admin route handler.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1];
  const isApi = pathname.startsWith("/api/");
  const barePath = isLocale(first) ? pathname.slice(first.length + 1) || "/" : pathname;
  const isAdmin = barePath === "/admin" || barePath.startsWith("/admin/") || pathname.startsWith("/api/admin");

  let response: NextResponse;
  if (isApi || isLocale(first)) {
    response = NextResponse.next({ request });
  } else {
    const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
    const locale = isLocale(cookie) ? cookie : DEFAULT_LOCALE;
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
    response = NextResponse.rewrite(url, { request });
  }

  if (!isAdmin || !SUPABASE_URL || !SUPABASE_ANON_KEY) return response;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => list.forEach(({ name, value, options }) => response.cookies.set(name, value, options)),
    },
  });
  const { data } = await supabase.auth.getUser();
  const isLogin = barePath === "/admin/login";
  if (!data.user && !isLogin && !isApi) {
    const login = request.nextUrl.clone();
    login.pathname = "/admin/login";
    login.search = "";
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  // Pages (no API, no Next internals, no files with an extension) + admin API.
  matcher: ["/((?!api|_next|.*\\..*).*)", "/api/admin/:path*"],
};
