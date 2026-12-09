import Link from "next/link";
import { redirect } from "next/navigation";
import AdminLoginForm from "@/features/admin/AdminLoginForm";
import { getAdminAccess } from "@/services/admin-auth";

export default async function AdminLoginPage() {
  const access = await getAdminAccess();
  if (access.status === "admin") redirect("/admin");

  return (
    <section aria-labelledby="admin-login-title" className="mx-auto max-w-md">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-accent">
        포트폴리오로 돌아가기
      </Link>
      <h1 id="admin-login-title" className="mt-8 text-3xl font-semibold tracking-tight sm:text-4xl">
        관리자 로그인
      </h1>
      {access.status === "forbidden" && (
        <p className="mt-4 text-sm text-red-700" role="alert">현재 계정에는 관리자 권한이 없습니다.</p>
      )}
      {access.status === "unavailable" && (
        <p className="mt-4 text-sm text-red-700" role="alert">관리자 권한을 확인할 수 없습니다. 잠시 뒤 다시 시도해 주세요.</p>
      )}
      <AdminLoginForm />
    </section>
  );
}
