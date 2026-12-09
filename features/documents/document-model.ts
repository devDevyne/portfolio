import { resumeTemplate } from "./resume-template";

export const DOCUMENT_ROOT = "/admin/documents";
export const DOCUMENT_BUCKET = "application-documents";
export const MAX_DOCUMENT_FILE = 4 * 1024 * 1024;

export const documentKinds = {
  resume: { label: "이력서", initial: resumeTemplate },
  "cover-letter": { label: "자기소개서", initial: "## 지원 동기\n\n## 관련 경험\n\n## 입사 후 기여\n" },
  portfolio: { label: "포트폴리오", initial: "## 소개\n\n## 대표 프로젝트\n\n## 핵심 기여\n" },
} as const;

export type DocumentKind = keyof typeof documentKinds;
export type DocumentExtension = "pdf" | "docx";
export type Application = {
  id: string;
  company: string;
  job_title: string;
  posting_url: string | null;
  updated_at: string;
};
export type DocumentSummary = {
  id: string;
  application_id: string | null;
  kind: DocumentKind;
  title: string;
  updated_at: string;
};
export type ApplicationDocument = DocumentSummary & { body_markdown: string };
export type DocumentFileSummary = DocumentSummary & {
  document_id: string | null;
  original_name: string;
  extension: DocumentExtension;
  byte_size: number;
  state: "pending" | "ready" | "deleting";
};
export type DocumentFile = DocumentFileSummary & { object_path: string; sha256: string };
export type ContentSource = { key: string; label: string };
export type Revision = { id: string; updatedAt: string };

export const fileMime = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
} as const;

export function isDocumentKind(value: string): value is DocumentKind {
  return Object.hasOwn(documentKinds, value);
}

export function isDocumentId(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value);
}

export function scopeHref(applicationId: string | null) {
  return applicationId ? DOCUMENT_ROOT + "/applications/" + applicationId : DOCUMENT_ROOT;
}

export function editorHref(path: "new" | "files/new", applicationId: string | null, kind: DocumentKind) {
  const query = new URLSearchParams({ kind });
  if (applicationId) query.set("application", applicationId);
  return DOCUMENT_ROOT + "/" + path + "?" + query;
}
