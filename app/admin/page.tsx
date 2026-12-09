import Link from "next/link";
import { signOutAdmin } from "@/app/admin/actions";
import ContentNavigation from "@/features/admin/ContentNavigation";
import { requireAdmin } from "@/services/admin-auth";

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const { logout } = await searchParams;

  return (
    <section aria-labelledby="admin-title" className="border-b border-border pb-9">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <h1 id="admin-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">포트폴리오 관리</h1>
        <form action={signOutAdmin}>
          <button
            type="submit"
            className="min-h-11 rounded-sm border border-border px-4 text-sm font-medium hover:border-accent hover:text-accent"
          >
            로그아웃
          </button>
        </form>
      </div>
      {logout === "failed" && (
        <p role="alert" className="mt-4 text-sm text-red-700">로그아웃에 실패했습니다. 다시 시도해 주세요.</p>
      )}
      <div className="mt-6"><ContentNavigation /></div>
      <Link href="/" className="mt-5 inline-flex min-h-11 items-center text-sm text-muted hover:text-accent">
        공개 포트폴리오 보기
      </Link>
    </section>
  );
}
