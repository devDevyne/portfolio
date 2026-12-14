"use client";

import { useEffect, useState } from "react";
import { PageLoading, ResultNotice } from "@/common/ui/Feedback";
import { contentButton } from "@/features/admin/ContentNavigation";
import { DOCUMENT_ROOT, type DocumentExtension } from "./document-model";

type PreviewResult = { type: "pdf"; url: string } | { type: "docx"; html: string } | { type: "error"; message: string };

function PreviewContent({ href, downloadHref, extension }: { href: string; downloadHref: string; extension: DocumentExtension }) {
  const [result, setResult] = useState<PreviewResult | null>(null);

  useEffect(() => {
    const request = new AbortController();
    let objectUrl: string | undefined;

    function fail(message: string) {
      if (!request.signal.aborted) setResult({ type: "error", message });
    }

    async function load() {
      try {
        const response = await fetch(href, { signal: request.signal, cache: "no-store" });
        if (!response.ok) {
          fail(response.status === 401 || response.status === 403
            ? "관리자 권한을 확인해 주세요."
            : "미리보기를 열 수 없습니다. 원본 파일을 확인해 주세요.");
          return;
        }

        if (extension === "pdf") {
          const file = await response.blob();
          if (request.signal.aborted) return;
          if (navigator.pdfViewerEnabled === false) {
            fail("이 브라우저는 PDF 미리보기를 지원하지 않습니다.");
            return;
          }
          objectUrl = URL.createObjectURL(file);
          setResult({ type: "pdf", url: objectUrl });
        } else {
          const { html } = await response.json();
          if (!request.signal.aborted) setResult({ type: "docx", html });
        }
      } catch {
        fail("미리보기를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
      }
    }

    void load();
    return () => {
      request.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [href, extension]);

  if (!result) return <PageLoading />;
  if (result.type === "error") return (
    <div className="space-y-3">
      <ResultNotice error>{result.message}</ResultNotice>
      <a href={downloadHref} className={contentButton}>원본 다운로드</a>
    </div>
  );
  if (result.type === "pdf") return (
    <object data={result.url} type="application/pdf" aria-label="PDF 파일 미리보기"
      className="h-[70vh] min-h-96 w-full rounded-sm border border-border">
      <a href={downloadHref} className={contentButton}>PDF 원본 다운로드</a>
    </object>
  );

  return (
    <>
      <p className="text-sm text-muted">DOCX 본문과 표를 표시합니다. 원본 서식과 이미지가 필요한 경우 파일을 내려받아 확인하세요.</p>
      <div className="project-prose max-h-[70vh] overflow-auto rounded-sm border border-border bg-white p-4 sm:p-6
        [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-border [&_td]:px-3
        [&_th]:border [&_th]:border-border [&_th]:bg-accent/5 [&_th]:px-3 [&_td_p]:my-1 [&_th_p]:my-1"
        dangerouslySetInnerHTML={{ __html: result.html }} />
    </>
  );
}

export default function DocumentFilePreview({ id, extension }: { id: string; extension: DocumentExtension }) {
  const [open, setOpen] = useState(false);
  const base = DOCUMENT_ROOT + "/files/" + id;

  return (
    <section aria-label="보관 파일 미리보기" className="space-y-3">
      <button type="button" aria-expanded={open} className={contentButton} onClick={() => setOpen(!open)}>
        {open ? "미리보기 닫기" : "파일 미리보기"}
      </button>
      {open && <PreviewContent key={id} href={base + "/preview"} downloadHref={base + "/download"} extension={extension} />}
    </section>
  );
}
