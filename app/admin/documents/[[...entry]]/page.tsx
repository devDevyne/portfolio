import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { PageLoading, ResultNotice } from "@/common/ui/Feedback";
import LinkFeedback from "@/common/ui/LinkFeedback";
import { contentButton } from "@/features/admin/ContentNavigation";
import {
  DOCUMENT_ROOT, documentKinds, editorHref, isDocumentId, isDocumentKind, scopeHref, type Application, type Revision,
} from "@/features/documents/document-model";
import { ApplicationForm, DeleteForm, DuplicateForm } from "@/features/documents/DocumentForms";
import DocumentEditorForm from "@/features/documents/DocumentEditorForm";
import { FileDetailsForm, FileUploadForm } from "@/features/documents/DocumentFileForms";
import { ApplicationList, DocumentGroups, FileList } from "@/features/documents/DocumentLists";
import DocumentPreview from "@/features/documents/DocumentPreview";
import DocumentFilePreview from "@/features/documents/DocumentFilePreview";
import { requireAdmin } from "@/services/admin-auth";
import {
  getApplication, getDocument, getDocumentFile, listApplications, listDocumentSources, listScope,
} from "@/services/admin-documents";
import { deleteApplication, deleteDocument, deleteFile, duplicateDocument, saveApplication, saveDocument, saveFileDetails } from "../actions";

function DocumentHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
      </div>
      {children}
    </header>
  );
}

function Back({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="inline-flex min-h-10 items-center text-sm font-medium text-accent hover:underline">{children} <LinkFeedback /></Link>;
}

const applicationLabel = (application: Application | null) => application ? application.company + " · " + application.job_title : "기본 문서";
const deletionNotice = (value: string | string[] | undefined) => {
  switch (value) {
    case "application": return "지원처를 삭제했습니다.";
    case "document": return "문서를 삭제했습니다.";
    case "file": return "파일을 삭제했습니다.";
    default: return null;
  }
};
const revision = (row: { id: string; updated_at: string }): Revision => ({ id: row.id, updatedAt: row.updated_at });

type DocumentsProps = PageProps<"/admin/documents/[[...entry]]">;

export default async function DocumentsPage(props: DocumentsProps) {
  const { supabase } = await requireAdmin();
  return (
    <Suspense fallback={<PageLoading />}>
      <DocumentsContent {...props} supabase={supabase} />
    </Suspense>
  );
}

async function DocumentsContent({ params, searchParams, supabase }: DocumentsProps & {
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"];
}) {
  const [{ entry = [] }, query] = await Promise.all([params, searchParams]);
  const [section, key, mode] = entry;

  if (!entry.length) {
    const [{ documents, files }, applications] = await Promise.all([listScope(supabase, null), listApplications(supabase)]);
    return (
      <>
        <DocumentHeader title="지원용 문서" subtitle="기본 문서와 회사·직무별 지원본을 관리합니다." />
        <ResultNotice>{deletionNotice(query.deleted)}</ResultNotice>
        <section aria-labelledby="base-documents-title" className="space-y-4">
          <h2 id="base-documents-title" className="text-xl font-semibold">기본 문서</h2>
          <DocumentGroups applicationId={null} documents={documents} files={files} />
        </section>
        <ApplicationList applications={applications} />
      </>
    );
  }

  if (section === "applications" && entry.length === 2 && key === "new") {
    return (
      <>
        <Back href={DOCUMENT_ROOT}>지원용 문서</Back>
        <DocumentHeader title="지원처 추가" />
        <ApplicationForm save={saveApplication.bind(null, null)} />
      </>
    );
  }

  if (section === "applications" && key && isDocumentId(key) && (entry.length === 2 || (entry.length === 3 && mode === "edit"))) {
    const application = await getApplication(supabase, key);
    if (!application) notFound();
    const href = scopeHref(application.id);

    if (mode === "edit") {
      return (
        <>
          <Back href={href}>지원처로 돌아가기</Back>
          <DocumentHeader title="지원처 정보 수정" subtitle={applicationLabel(application)} />
          <ApplicationForm application={application} save={saveApplication.bind(null, revision(application))} />
          <DeleteForm label="지원처 삭제" message="문서와 업로드 파일이 없는 지원처를 삭제합니다."
            remove={deleteApplication.bind(null, revision(application))} />
        </>
      );
    }

    const { documents, files } = await listScope(supabase, application.id);
    return (
      <>
        <Back href={DOCUMENT_ROOT}>지원용 문서</Back>
        <DocumentHeader title={application.company} subtitle={application.job_title}>
          <Link href={href + "/edit"} className={contentButton}>지원처 수정</Link>
        </DocumentHeader>
        <ResultNotice>{query.saved === "1" ? "지원처 정보를 저장했습니다." : deletionNotice(query.deleted)}</ResultNotice>
        {application.posting_url && <a href={application.posting_url} target="_blank" rel="noopener noreferrer"
          className="text-sm text-accent underline underline-offset-4">채용 공고 열기</a>}
        <DocumentGroups applicationId={application.id} documents={documents} files={files} />
      </>
    );
  }

  const newDocument = entry.length === 1 && section === "new";
  const newUpload = entry.length === 2 && section === "files" && key === "new";
  if (newDocument || newUpload) {
    const { kind, application: applicationId, document: linkedId } = query;
    if (typeof kind !== "string" || !isDocumentKind(kind) ||
      (applicationId !== undefined && (typeof applicationId !== "string" || !isDocumentId(applicationId)))) notFound();
    const application = applicationId ? await getApplication(supabase, applicationId) : null;
    if (applicationId && !application) notFound();
    const id = application?.id ?? null;
    const label = documentKinds[kind].label;
    if (newUpload) {
      const { documents } = await listScope(supabase, id);
      return (
        <>
          <Back href={scopeHref(id)}>{applicationLabel(application)}</Back>
          <DocumentHeader title={label + " 파일 업로드"} />
          <FileUploadForm kind={kind} applicationId={id}
            initialDocument={typeof linkedId === "string" && documents.some(doc => doc.id === linkedId && doc.kind === kind) ? linkedId : undefined}
            options={documents.filter(doc => doc.kind === kind)} />
        </>
      );
    }
    const sources = await listDocumentSources(supabase);
    return (
      <>
        <Back href={scopeHref(id)}>{applicationLabel(application)}</Back>
        <DocumentHeader title={label + " 작성"} />
        <DocumentEditorForm key={label + (id ?? "base")} kind={kind} saved={null} sources={sources} save={saveDocument.bind(null, id, null)} />
      </>
    );
  }

  if (section === "files" && entry.length === 2 && key && isDocumentId(key)) {
    const file = await getDocumentFile(supabase, key);
    if (!file) notFound();
    const [application, { documents }] = await Promise.all([
      file.application_id ? getApplication(supabase, file.application_id) : null,
      listScope(supabase, file.application_id),
    ]);
    return (
      <>
        <Back href={scopeHref(file.application_id)}>{applicationLabel(application)}</Back>
        <DocumentHeader title={file.title} subtitle={documentKinds[file.kind].label + " · " + file.original_name}>
          {file.state === "ready" && <a href={DOCUMENT_ROOT + "/files/" + file.id + "/download"} className={contentButton}>원본 다운로드</a>}
        </DocumentHeader>
        <ResultNotice>{query.uploaded === "1" && file.state === "ready"
          ? "파일 업로드를 완료했습니다." : query.saved === "1" ? "파일 정보를 저장했습니다." : null}</ResultNotice>
        {file.state === "ready" && <DocumentFilePreview key={file.id} id={file.id} extension={file.extension} />}
        {file.state !== "deleting" && (
          <FileDetailsForm key={file.updated_at} file={file} options={documents.filter(doc => doc.kind === file.kind)}
            save={saveFileDetails.bind(null, revision(file))} />
        )}
        {file.state === "pending" && (
          <div className="space-y-3 border-t border-border pt-5">
            <p className="text-sm text-muted">업로드가 완료되지 않았습니다. 같은 원본 파일을 선택해 다시 시도할 수 있습니다.</p>
            <FileUploadForm id={file.id} kind={file.kind} applicationId={file.application_id} options={[]} retry />
          </div>
        )}
        {file.state === "deleting" && <p className="text-sm text-muted">삭제가 완료되지 않았습니다. 아래에서 다시 시도할 수 있습니다.</p>}
        <DeleteForm label={file.state === "deleting" ? "파일 삭제 재시도" : "파일 삭제"}
          message="보관 파일과 파일 정보가 삭제됩니다." remove={deleteFile.bind(null, file.id)} />
      </>
    );
  }

  if (section && isDocumentId(section) && (entry.length === 1 || (entry.length === 2 && key === "preview"))) {
    const document = await getDocument(supabase, section);
    if (!document) notFound();
    const href = DOCUMENT_ROOT + "/" + document.id;
    if (key === "preview") {
      return <DocumentPreview title={document.title} content={document.body_markdown} editHref={href} />;
    }
    const [application, applications, sources, { files }] = await Promise.all([
      document.application_id ? getApplication(supabase, document.application_id) : null,
      listApplications(supabase), listDocumentSources(supabase), listScope(supabase, document.application_id),
    ]);
    const attached = files.filter(file => file.document_id === document.id);
    return (
      <>
        <Back href={scopeHref(document.application_id)}>{applicationLabel(application)}</Back>
        <DocumentHeader title={documentKinds[document.kind].label + " 편집"}>
          <Link href={href + "/preview"} prefetch={false} className={contentButton}>A4 미리보기 · PDF 내보내기 <LinkFeedback /></Link>
        </DocumentHeader>
        <DocumentEditorForm document={document} key={document.updated_at} kind={document.kind} sources={sources}
          saved={query.copied === "1" ? "지원본을 복제했습니다." : query.saved === "1" ? "문서를 저장했습니다." : null}
          save={saveDocument.bind(null, document.application_id, revision(document))} />
        <section className="space-y-4 border-t border-border pt-5" aria-labelledby="duplicate-title">
          <h2 id="duplicate-title" className="text-lg font-semibold">지원처별 복제</h2>
          {applications.length ? (
            <DuplicateForm applications={applications} duplicate={duplicateDocument.bind(null, document.id)} />
          ) : <Link href={DOCUMENT_ROOT + "/applications/new"} className={contentButton}>지원처 추가</Link>}
        </section>
        <section className="space-y-4 border-t border-border pt-5" aria-labelledby="attached-files-title">
          <h2 id="attached-files-title" className="text-lg font-semibold">연결된 파일</h2>
          {attached.length ? <FileList files={attached} /> : <p className="text-sm text-muted">연결된 파일이 없습니다.</p>}
          <Link href={editorHref("files/new", document.application_id, document.kind) + "&document=" + document.id}
            className={contentButton}>이 문서에 파일 업로드</Link>
        </section>
        <DeleteForm label="문서 삭제" message="편집한 본문이 삭제됩니다. 연결했던 파일은 지원처에 남습니다."
          remove={deleteDocument.bind(null, revision(document))} />
      </>
    );
  }

  notFound();
}
