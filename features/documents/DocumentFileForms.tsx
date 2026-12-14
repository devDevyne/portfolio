"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useRef, useState, useTransition, type FormEvent } from "react";
import { ResultNotice, Spinner } from "@/common/ui/Feedback";
import { primaryContentButton } from "@/features/admin/ContentNavigation";
import { DOCUMENT_ROOT, MAX_DOCUMENT_FILE, type DocumentFileSummary, type DocumentKind, type DocumentSummary } from "./document-model";
import { fieldControl } from "./DocumentForms";

type Action = (previous: string | null, form: FormData) => Promise<string | null>;

function DocumentSelect({ options, initial = "" }: { options: DocumentSummary[]; initial?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <div>
      <label htmlFor="file-document" className="block text-sm font-medium">연결 문서</label>
      <select id="file-document" name="document_id" className={fieldControl} value={value} onChange={event => setValue(event.target.value)}>
        <option value="">연결 없이 보관</option>
        {options.map(document => <option key={document.id} value={document.id}>{document.title}</option>)}
      </select>
    </div>
  );
}

export function FileUploadForm({ id, kind, applicationId, options, initialDocument, retry = false }: {
  id?: string;
  kind: DocumentKind;
  applicationId: string | null;
  options: DocumentSummary[];
  initialDocument?: string;
  retry?: boolean;
}) {
  const router = useRouter();
  const attempt = useRef(id);
  const submitting = useRef(false);
  const [uploading, setUploading] = useState(false);
  const [navigating, startNavigation] = useTransition();
  const busy = uploading || navigating;
  const progressMessage = navigating ? "파일 상세 불러오는 중…" : uploading ? "업로드 중…" : "";
  const [error, setError] = useState("");
  const [retryHref, setRetryHref] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || submitting.current) return;
    setError("");
    setRetryHref("");
    const form = new FormData(event.currentTarget);
    const file = form.get("file");
    if (!(file instanceof File) || !file.size || file.size > MAX_DOCUMENT_FILE) {
      setError("4MB 이하의 PDF 또는 DOCX 파일을 선택해 주세요.");
      return;
    }

    submitting.current = true;
    setUploading(true);
    try {
      attempt.current ??= crypto.randomUUID();
      form.set("id", attempt.current);
      const response = await fetch(DOCUMENT_ROOT + "/files/upload", { method: "POST", body: form });
      if (response.status === 413) { setError("파일은 4MB 이하만 업로드할 수 있습니다."); return; }
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "업로드에 실패했습니다.");
        setRetryHref(result.retry || "");
        return;
      }
      startNavigation(() => {
        router.push(result.href);
        router.refresh();
      });
    } catch {
      setError("업로드를 완료하지 못했습니다. 같은 파일로 다시 시도해 주세요.");
    } finally {
      submitting.current = false;
      setUploading(false);
    }
  }

  return (
    <>
      <span role="status" className="sr-only">{progressMessage}</span>
      <form action={DOCUMENT_ROOT + "/files/upload"} method="post" encType="multipart/form-data" onSubmit={submit} className="max-w-xl space-y-5" aria-busy={busy}>
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="application_id" value={applicationId ?? ""} />
        {retry ? <input type="hidden" name="retry" value="1" /> : (
          <>
            <label className="block text-sm font-medium">표시 제목
              <input name="title" required maxLength={150} className={fieldControl} />
            </label>
            <DocumentSelect options={options} initial={initialDocument} />
          </>
        )}
        <label className="block text-sm font-medium">파일
          <input type="file" name="file" required accept=".pdf,.docx" className={fieldControl} />
        </label>
        <p className="text-xs text-muted">PDF 또는 DOCX · 파일당 최대 4MB</p>
        <ResultNotice error>{error}</ResultNotice>
        {retryHref && !retry && <Link href={retryHref} className="block text-sm text-accent underline">업로드 기록 열기</Link>}
        <button disabled={busy} className={primaryContentButton + " gap-2"}>
          {busy && <Spinner />}
          {progressMessage || (retry ? "업로드 재시도" : "파일 업로드")}
        </button>
      </form>
    </>
  );
}

export function FileDetailsForm({ file, options, save }: { file: DocumentFileSummary; options: DocumentSummary[]; save: Action }) {
  const [error, action, pending] = useActionState(save, null);
  const [title, setTitle] = useState(file.title);

  return (
    <form action={action} className="max-w-xl space-y-5" aria-busy={pending}>
      <label className="block text-sm font-medium">표시 제목
        <input name="title" required maxLength={150} className={fieldControl} value={title} onChange={event => setTitle(event.target.value)} />
      </label>
      <DocumentSelect options={options} initial={file.document_id ?? ""} />
      <ResultNotice error>{error}</ResultNotice>
      <button disabled={pending} className={primaryContentButton}>{pending ? "저장 중…" : "파일 정보 저장"}</button>
    </form>
  );
}
