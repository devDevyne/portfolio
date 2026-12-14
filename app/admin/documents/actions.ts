"use server";

import { redirect } from "next/navigation";
import { createRequestAdminClient, requireAdmin } from "@/services/admin-auth";
import { copyDocumentSources, getDocument, getDocumentFile } from "@/services/admin-documents";
import {
  DOCUMENT_ROOT, isDocumentId, isDocumentKind, scopeHref, type Revision,
} from "@/features/documents/document-model";
import { deleteStoredDocumentFile } from "@/services/admin-document-files";

const stale = "다른 곳에서 항목이 변경되었습니다. 새로고침 후 다시 시도해 주세요.";
const failed = "변경사항을 저장할 수 없습니다. 잠시 뒤 다시 시도해 주세요.";

async function mutationClient() {
  const { supabase } = await requireAdmin(await createRequestAdminClient(true));
  return supabase;
}

function formText(form: FormData, field: string) {
  const value = form.get(field);
  return typeof value === "string" ? value.trim() : "";
}

export async function saveApplication(reference: Revision | null, _previous: string | null, form: FormData) {
  const supabase = await mutationClient();
  const company = formText(form, "company");
  const job_title = formText(form, "job_title");
  const posting = formText(form, "posting_url");
  if (!company || !job_title || company.length > 120 || job_title.length > 120) return "회사와 지원 직무를 각각 120자 이내로 입력해 주세요.";
  if (posting && (posting.length > 2000 || !URL.canParse(posting) || !/^https?:\/\//.test(posting))) return "공고 URL은 http:// 또는 https://로 시작해야 합니다.";

  const values = { company, job_title, posting_url: posting || null };
  const table = supabase.from("document_applications");
  const { data, error } = await (reference
    ? table.update(values).eq("id", reference.id).eq("updated_at", reference.updatedAt)
    : table.insert(values)).select("id").maybeSingle<{ id: string }>();
  if (error) return failed;
  if (!data) return stale;
  redirect(scopeHref(data.id) + "?saved=1");
}

export async function deleteApplication(reference: Revision) {
  const supabase = await mutationClient();
  const { data, error } = await supabase.from("document_applications").delete().eq("id", reference.id)
    .eq("updated_at", reference.updatedAt).select("id").maybeSingle();
  if (error?.code === "23503" || error?.code === "23001") return "이 지원처에 저장된 문서와 파일을 정리한 뒤 삭제할 수 있습니다.";
  if (error) return "지원처를 삭제하지 못했습니다.";
  if (!data) return stale;
  redirect(DOCUMENT_ROOT + "?deleted=application");
}

export async function saveDocument(applicationId: string | null, reference: Revision | null, _previous: string | null, form: FormData) {
  const supabase = await mutationClient();
  const title = formText(form, "title");
  const body_markdown = form.get("body_markdown");
  const kind = formText(form, "kind");

  if (!title || title.length > 150) return "제목을 150자 이내로 입력해 주세요.";
  const editingTitleOnly = reference && body_markdown === null;
  if (!editingTitleOnly && (typeof body_markdown !== "string" || body_markdown.length > 250000)) {
    return "본문은 25만 자 이내로 입력해 주세요.";
  }
  if (!reference && !isDocumentKind(kind)) return "문서 유형을 선택해 주세요.";
  if (applicationId && !isDocumentId(applicationId)) return "지원처를 확인해 주세요.";

  const table = supabase.from("application_documents");
  const { data, error } = await (reference
    ? table.update(typeof body_markdown === "string" ? { title, body_markdown } : { title })
      .eq("id", reference.id).eq("updated_at", reference.updatedAt)
    : table.insert({ application_id: applicationId, kind, title, body_markdown })).select("id").maybeSingle<{ id: string }>();
  if (error?.code === "23503") return "지원처를 다시 선택해 주세요.";
  if (error) return failed;
  if (!data) return stale;
  redirect(DOCUMENT_ROOT + "/" + data.id + "?saved=1");
}

export async function duplicateDocument(id: string, _previous: string | null, form: FormData) {
  const supabase = await mutationClient();
  const applicationId = formText(form, "application_id");
  if (!isDocumentId(applicationId)) return "복제할 지원처를 선택해 주세요.";
  const document = await getDocument(supabase, id);
  if (!document) return "복제할 원본 문서를 찾을 수 없습니다.";

  const { data, error } = await supabase.from("application_documents").insert({
    application_id: applicationId, kind: document.kind, title: document.title, body_markdown: document.body_markdown,
  }).select("id").single<{ id: string }>();
  if (error?.code === "23503") return "지원처를 다시 선택해 주세요.";
  if (error) return failed;
  redirect(DOCUMENT_ROOT + "/" + data.id + "?copied=1");
}

export async function deleteDocument(reference: Revision) {
  const supabase = await mutationClient();
  const { data, error } = await supabase.from("application_documents").delete().eq("id", reference.id)
    .eq("updated_at", reference.updatedAt).select("application_id").maybeSingle<{ application_id: string | null }>();
  if (error) return "문서를 삭제하지 못했습니다.";
  if (!data) return stale;
  redirect(scopeHref(data.application_id) + "?deleted=document");
}

export async function importDocumentContent(keys: string[]) {
  const supabase = await mutationClient();
  if (!Array.isArray(keys) || keys.some(key => typeof key !== "string")) return null;
  return copyDocumentSources(supabase, keys);
}

export async function saveFileDetails(reference: Revision, _previous: string | null, form: FormData) {
  const supabase = await mutationClient();
  const title = formText(form, "title");
  const documentId = formText(form, "document_id");
  if (!title || title.length > 150) return "제목을 150자 이내로 입력해 주세요.";
  if (documentId && !isDocumentId(documentId)) return "연결 문서를 확인해 주세요.";
  const { data, error } = await supabase.from("document_files").update({ title, document_id: documentId || null })
    .eq("id", reference.id).eq("updated_at", reference.updatedAt).neq("state", "deleting").select("id").maybeSingle();
  if (error?.code === "23503") return "같은 지원처와 유형의 문서만 연결할 수 있습니다.";
  if (error) return failed;
  if (!data) return stale;
  redirect(DOCUMENT_ROOT + "/files/" + reference.id + "?saved=1");
}

export async function deleteFile(id: string) {
  const supabase = await mutationClient();
  const file = await getDocumentFile(supabase, id);
  if (!file) redirect(DOCUMENT_ROOT);
  const error = await deleteStoredDocumentFile(supabase, file);
  if (error) return error;
  redirect(scopeHref(file.application_id) + "?deleted=file");
}
