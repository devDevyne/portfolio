"use server";

import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { ADMIN_LOGIN_PATH, createRequestAdminClient, getAdminAccess, requireAdmin } from "@/services/admin-auth";

export async function signInAdmin(_previous: string | null, formData: FormData) {
  const email = formData.get("email");
  const password = formData.get("password");

  if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
    return "이메일과 비밀번호를 입력해 주세요.";
  }

  const supabase = await createRequestAdminClient(true);
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) {
    if (error.status === 429) return "로그인 시도가 많습니다. 잠시 뒤 다시 시도해 주세요.";
    if (isAuthRetryableFetchError(error) || (error.status ?? 0) >= 500) {
      return "로그인 서비스에 연결할 수 없습니다. 잠시 뒤 다시 시도해 주세요.";
    }
    return "이메일 또는 비밀번호를 확인해 주세요.";
  }

  const access = await getAdminAccess(supabase);
  if (access.status !== "admin") {
    await supabase.auth.signOut({ scope: "local" });
    return access.status === "forbidden"
      ? "관리자 권한이 없는 계정입니다."
      : "관리자 권한을 확인할 수 없습니다. 잠시 뒤 다시 시도해 주세요.";
  }

  redirect("/admin");
}

export async function signOutAdmin() {
  const supabase = await createRequestAdminClient(true);
  await requireAdmin(supabase);
  const { error } = await supabase.auth.signOut({ scope: "local" });
  redirect(error ? "/admin?logout=failed" : ADMIN_LOGIN_PATH);
}
