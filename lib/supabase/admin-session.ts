import "server-only";
import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";

export function createAdminSessionClient(cookies: CookieMethodsServer) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key?.startsWith("sb_publishable_")) {
    throw new Error("Supabase URL과 Publishable key 환경변수가 필요합니다.");
  }

  return createServerClient(url, key, {
    cookies,
    cookieOptions: {
      name: "portfolio-admin-session",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    },
    global: {
      fetch: (input, init) => fetch(input, {
        ...init,
        cache: "no-store",
        signal: init?.signal
          ? AbortSignal.any([init.signal, AbortSignal.timeout(15_000)])
          : AbortSignal.timeout(15_000),
      }),
    },
  });
}
