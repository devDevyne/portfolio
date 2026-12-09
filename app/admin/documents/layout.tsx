import Link from "next/link";
import type { ReactNode } from "react";
import ContentNavigation from "@/features/admin/ContentNavigation";

export default function DocumentsLayout({ children }: { children: ReactNode }) {
  return (
    <div data-documents-layout className="space-y-7">
      <Link href="/admin" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-accent">관리자 홈</Link>
      <ContentNavigation active="documents" />
      {children}
    </div>
  );
}
