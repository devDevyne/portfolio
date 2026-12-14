import Link from "next/link";
import LinkFeedback from "@/common/ui/LinkFeedback";
import { contentButton } from "@/features/admin/ContentNavigation";
import { DOCUMENT_ROOT, documentKinds, editorHref, scopeHref, type Application, type DocumentFileSummary, type DocumentKind, type DocumentSummary } from "./document-model";

const linkStyle = "font-medium text-foreground hover:text-accent hover:underline underline-offset-4";
const fileStatus = { pending: "업로드 대기", ready: "", deleting: "삭제 대기" } as const;

export function ApplicationList({ applications }: { applications: Application[] }) {
  return (
    <section className="space-y-4" aria-labelledby="applications-title">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="applications-title" className="text-xl font-semibold">회사별 지원처</h2>
        <Link href={DOCUMENT_ROOT + "/applications/new"} className={contentButton}>지원처 추가 <LinkFeedback /></Link>
      </div>
      {applications.length ? (
        <ul className="divide-y divide-border border-y border-border">
          {applications.map(application => (
            <li key={application.id} className="py-3">
              <Link href={scopeHref(application.id)} className={linkStyle + " inline-flex min-h-10 items-center"}>
                {application.company} · {application.job_title} <LinkFeedback />
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted">등록된 지원처가 없습니다.</p>}
    </section>
  );
}

export function FileList({ files }: { files: DocumentFileSummary[] }) {
  return (
    <ul className="space-y-2">
      {files.map(file => (
        <li key={file.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
          <Link href={DOCUMENT_ROOT + "/files/" + file.id} className={linkStyle}>{file.title} <LinkFeedback /></Link>
          <span className="text-xs text-muted">{[file.extension.toUpperCase(), fileStatus[file.state]].filter(Boolean).join(" · ")}</span>
        </li>
      ))}
    </ul>
  );
}

export function DocumentGroups({ applicationId, documents, files }: {
  applicationId: string | null;
  documents: DocumentSummary[];
  files: DocumentFileSummary[];
}) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {(Object.keys(documentKinds) as DocumentKind[]).map(kind => {
        const categoryDocuments = documents.filter(document => document.kind === kind);
        const categoryFiles = files.filter(file => file.kind === kind);
        return (
          <section key={kind} className="flex min-w-0 flex-col gap-4 rounded-sm border border-border p-4 sm:p-5">
            <h2 className="text-lg font-semibold">{documentKinds[kind].label}</h2>
            <div>
              <h3 className="mb-2 text-xs font-medium text-muted">작성 문서</h3>
              {categoryDocuments.length ? (
                <ul className="space-y-2 text-sm">
                  {categoryDocuments.map(document => <li key={document.id}>
                    <Link href={DOCUMENT_ROOT + "/" + document.id} className={linkStyle}>{document.title} <LinkFeedback /></Link>
                  </li>)}
                </ul>
              ) : <p className="text-sm text-muted">저장된 문서가 없습니다.</p>}
            </div>
            <div className="border-t border-border pt-3">
              <h3 className="mb-2 text-xs font-medium text-muted">보관 파일</h3>
              {categoryFiles.length ? <FileList files={categoryFiles} /> : <p className="text-sm text-muted">보관된 파일이 없습니다.</p>}
            </div>
            <div className="mt-auto flex flex-wrap gap-2 border-t border-border pt-3">
              <Link href={editorHref("new", applicationId, kind)} aria-label={documentKinds[kind].label + " 작성"} className={contentButton + " px-3"}>작성 <LinkFeedback /></Link>
              <Link href={editorHref("files/new", applicationId, kind)} aria-label={documentKinds[kind].label + " 파일 업로드"} className={contentButton + " px-3"}>파일 업로드 <LinkFeedback /></Link>
            </div>
          </section>
        );
      })}
    </div>
  );
}
