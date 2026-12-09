import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "포트폴리오 관리 | 안중겸 · Devyne An",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div data-admin-layout className="mx-auto w-full max-w-4xl py-16 sm:py-24">{children}</div>;
}
