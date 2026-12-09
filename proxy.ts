import { NextResponse, type NextRequest } from "next/server";
import type { CookieMethodsServer } from "@supabase/ssr";
import { createAdminSessionClient } from "@/lib/supabase/admin-session";

export async function proxy(request: NextRequest) {
  const pendingCookies: Parameters<NonNullable<CookieMethodsServer["setAll"]>>[0] = [];
  const responseHeaders = new Headers({ "Cache-Control": "private, no-store" });
  const supabase = createAdminSessionClient({
    getAll: () => request.cookies.getAll(),
    setAll: (cookies, headers) => {
      for (const { name, value } of cookies) request.cookies.set(name, value);
      pendingCookies.push(...cookies);
      for (const [name, value] of Object.entries(headers)) responseHeaders.set(name, value);
    },
  });

  // Refresh expired access tokens before a Server Component reads the session.
  await supabase.auth.getClaims();
  const response = NextResponse.next({ request, headers: responseHeaders });
  for (const { name, value, options } of pendingCookies) response.cookies.set(name, value, options);
  return response;
}

export const config = { matcher: "/admin/:path*" };
