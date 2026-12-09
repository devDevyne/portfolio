import "server-only";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createAdminSessionClient } from "@/lib/supabase/admin-session";

export const ADMIN_LOGIN_PATH = "/admin/login";

type AdminClient = ReturnType<typeof createAdminSessionClient>;

export async function createRequestAdminClient(writableCookies = false) {
  const cookieStore = await cookies();
  return createAdminSessionClient({
    getAll: () => cookieStore.getAll(),
    setAll: (updates) => {
      // Server Components receive refreshed cookies from the proxy.
      if (!writableCookies) return;
      for (const { name, value, options } of updates) cookieStore.set(name, value, options);
    },
  });
}

export async function getAdminAccess(client?: AdminClient) {
  const supabase = client ?? await createRequestAdminClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError && (isAuthRetryableFetchError(authError) || (authError.status ?? 0) >= 500)) {
    return { status: "unavailable" } as const;
  }
  if (authError || !user) return { status: "signed-out" } as const;

  const { data: membership, error } = await supabase.from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) return { status: "unavailable" } as const;
  if (!membership) return { status: "forbidden" } as const;
  return { status: "admin", userId: user.id, supabase } as const;
}

export async function requireAdmin(client?: AdminClient) {
  const access = await getAdminAccess(client);
  if (access.status !== "admin") redirect(ADMIN_LOGIN_PATH);
  return access;
}
