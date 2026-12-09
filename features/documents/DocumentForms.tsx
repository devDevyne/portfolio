"use client";

import { useActionState, useState } from "react";
import { contentButton, primaryContentButton } from "@/features/admin/ContentNavigation";
import type { Application } from "./document-model";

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
