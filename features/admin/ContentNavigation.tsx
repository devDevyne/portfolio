import Link from "next/link";
import LinkFeedback from "@/common/ui/LinkFeedback";
import { sections, type ContentSection } from "./content-fields";

export const contentButton = "inline-flex min-h-11 items-center justify-center rounded-sm border border-border px-4 text-sm font-medium hover:border-accent hover:text-accent";
export const primaryContentButton = "inline-flex min-h-11 items-center justify-center rounded-sm bg-accent px-4 text-sm font-semibold text-white hover:bg-accent/90 disabled:opacity-60";

export default function ContentNavigation({ active }: { active?: ContentSection | "documents" }) {
  return (
    <nav aria-label="콘텐츠 관리" className="flex flex-wrap gap-x-6 gap-y-2 border-b border-border">
      {Object.entries({ ...sections, documents: { label: "지원용 문서" } }).map(([section, { label }]) => (
        <Link
          key={section}
          href={`/admin/${section}`}
          aria-current={active === section ? "page" : undefined}
          className={`inline-flex min-h-11 items-center border-b-2 text-sm font-medium hover:text-accent ${active === section ? "border-accent text-accent" : "border-transparent text-muted"}`}
        >
          {label} <LinkFeedback />
        </Link>
      ))}
    </nav>
  );
}
