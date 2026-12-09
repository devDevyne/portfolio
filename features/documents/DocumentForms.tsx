"use client";

import { useActionState, useState, useTransition } from "react";
import { importDocumentContent } from "@/app/admin/documents/actions";
import { contentButton, primaryContentButton } from "@/features/admin/ContentNavigation";
import { documentKinds, type Application, type ApplicationDocument, type ContentSource, type DocumentKind } from "./document-model";

type Action = (previous: string | null, form: FormData) => Promise<string | null>;
export const fieldControl = "mt-2 block w-full rounded-sm border border-border bg-background px-3 py-2.5 text-base";

function ActionMessage({ error }: { error: string | null }) {
  return error && <p role="alert" className="text-sm text-red-700">{error}</p>;
}

export function ApplicationForm({ application, save }: { application?: Application; save: Action }) {
  const [error, action, pending] = useActionState(save, null);
  const [company, setCompany] = useState(application?.company ?? "");
  const [position, setPosition] = useState(application?.job_title ?? "");
  const [url, setUrl] = useState(application?.posting_url ?? "");
  return (
    <form action={action} aria-busy={pending} className="grid max-w-2xl gap-5">
      <label className="text-sm font-medium">회사
        <input name="company" required maxLength={120} className={fieldControl} value={company} onChange={event => setCompany(event.target.value)} />
      </label>
      <label className="text-sm font-medium">지원 직무
        <input name="job_title" required maxLength={120} className={fieldControl} value={position} onChange={event => setPosition(event.target.value)} />
      </label>
      <label className="text-sm font-medium">공고 URL
        <input name="posting_url" type="url" maxLength={2000} className={fieldControl} value={url} onChange={event => setUrl(event.target.value)} />
      </label>
      <ActionMessage error={error} />
      <button disabled={pending} className={primaryContentButton + " justify-self-start"}>{pending ? "저장 중…" : "지원처 저장"}</button>
    </form>
  );
}

export function DocumentForm({ document, kind, sources, save, saved }: {
  document?: ApplicationDocument;
  kind: DocumentKind;
  sources: ContentSource[];
  save: Action;
  saved: string | null;
}) {
  const [error, action, pending] = useActionState(save, null);
  const [title, setTitle] = useState(document?.title ?? documentKinds[kind].label);
  const [body, setBody] = useState(document?.body_markdown ?? documentKinds[kind].initial);
  const [keys, setKeys] = useState<string[]>([]);
  const [importError, setImportError] = useState("");
  const [isImporting, startImport] = useTransition();
  const [changed, setChanged] = useState(false);

  function importContent() {
    setImportError("");
    startImport(async () => {
      try {
        const content = await importDocumentContent(keys);
        if (content === null) { setImportError("선택한 내용을 가져오지 못했습니다. 항목을 다시 확인해 주세요."); return; }
        setBody(current => [current.trimEnd(), content].filter(Boolean).join("\n\n"));
        setKeys([]);
        setChanged(true);
      } catch {
        setImportError("선택한 내용을 가져오지 못했습니다. 다시 시도해 주세요.");
      }
    });
  }

  return (
    <form action={action} className="space-y-5" aria-busy={pending}>
      <input type="hidden" name="kind" value={kind} />
      <label className="block text-sm font-medium">문서 제목
        <input name="title" required maxLength={150} className={fieldControl} value={title}
          onChange={event => { setTitle(event.target.value); setChanged(true); }} />
      </label>
      {sources.length > 0 && (
        <details className="border-y border-border py-3">
          <summary className="cursor-pointer py-2 text-sm font-medium text-accent">경력 및 프로젝트 가져오기</summary>
          <div className="grid gap-2 py-3 sm:grid-cols-2">
            {sources.map(({ key, label }) => (
              <label key={key} className="flex min-h-8 items-center gap-2 text-sm">
                <input type="checkbox" checked={keys.includes(key)} className="size-4 accent-accent"
                  onChange={event => setKeys(current => event.target.checked ? [...current, key] : current.filter(item => item !== key))} />
                {label}
              </label>
            ))}
          </div>
          <p className="mb-3 text-xs text-muted">선택한 항목의 내용이 문서 하단에 추가됩니다.</p>
          <button type="button" disabled={!keys.length || isImporting || pending} onClick={importContent}
            className={contentButton + " disabled:opacity-50"}>{isImporting ? "가져오는 중…" : "선택 항목 추가"}</button>
          {importError && <p role="alert" className="mt-3 text-sm text-red-700">{importError}</p>}
        </details>
      )}
      <div>
        <label htmlFor="document-body" className="block text-sm font-medium">Markdown 본문</label>
        <textarea id="document-body" name="body_markdown" rows={16} maxLength={250000} className={fieldControl + " font-mono"} value={body}
          onChange={event => { setBody(event.target.value); setChanged(true); }} />
      </div>
      {saved && !changed && !error && <p role="status" className="text-sm text-accent">{saved}</p>}
      <ActionMessage error={error} />
      <button disabled={pending || isImporting} className={primaryContentButton}>{pending ? "저장 중…" : "문서 저장"}</button>
    </form>
  );
}

export function DuplicateForm({ applications, duplicate }: { applications: Application[]; duplicate: Action }) {
  const [error, action, pending] = useActionState(duplicate, null);
  return (
    <form action={action} className="max-w-lg space-y-3">
      <div>
        <label htmlFor="duplicate-application" className="block text-sm font-medium">복제할 지원처</label>
        <select id="duplicate-application" name="application_id" required className={fieldControl} defaultValue="">
          <option value="">회사와 직무를 선택해 주세요</option>
          {applications.map(application => <option key={application.id} value={application.id}>{application.company} · {application.job_title}</option>)}
        </select>
      </div>
      <ActionMessage error={error} />
      <button disabled={pending} className={contentButton + " disabled:opacity-50"}>{pending ? "복제 중…" : "저장된 본문 복제"}</button>
    </form>
  );
}

export function DeleteForm({ label, message, remove }: { label: string; message: string; remove: Action }) {
  const [error, action, pending] = useActionState(remove, null);
  return (
    <details className="border-t border-border pt-5">
      <summary className="w-fit cursor-pointer text-sm font-medium text-red-700">{label}</summary>
      <form action={action} className="mt-4 space-y-3">
        <p className="text-sm text-muted">{message}</p>
        <ActionMessage error={error} />
        <button disabled={pending} className="min-h-11 rounded-sm border border-red-700 px-4 text-sm font-medium text-red-700 disabled:opacity-60">
          {pending ? "삭제 중…" : "삭제 확인"}
        </button>
      </form>
    </details>
  );
}
