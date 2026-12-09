import Link from "next/link";
import ProjectMarkdown from "@/features/work/ProjectMarkdown";
import DocumentPrintButton from "./DocumentPrintButton";
import "./document-print.css";

export default function DocumentPreview({ title, content, editHref }: { title: string; content: string; editHref: string }) {
  return (
    <div className="document-print-page">
      <div data-print-ui className="mb-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={editHref} className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">문서 편집으로</Link>
          <DocumentPrintButton />
        </div>
        <p className="text-sm text-muted">인쇄 창에서 용지를 A4로 설정하고, 머리글 및 바닥글을 끈 뒤 PDF로 저장하세요.</p>
      </div>
      <article className="document-paper">
        <h1>{title}</h1>
        {content.trim() ? (
          <div className="project-prose"><ProjectMarkdown content={content} expandDetails /></div>
        ) : <p data-print-ui className="mt-4 text-sm text-muted">본문이 비어 있습니다.</p>}
      </article>
    </div>
  );
}
