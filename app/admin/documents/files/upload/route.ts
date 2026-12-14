import { getAdminAccess, createRequestAdminClient } from "@/services/admin-auth";
import { DOCUMENT_ROOT, isDocumentId, isDocumentKind } from "@/features/documents/document-model";
import { getDocumentFile } from "@/services/admin-documents";
import { storeDocumentFile, validateDocumentFile } from "@/services/admin-document-files";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) {
    return Response.json({ error: "이 페이지에서 다시 업로드해 주세요." }, { status: 403 });
  }

  const access = await getAdminAccess(await createRequestAdminClient(true));
  if (access.status !== "admin") {
    return Response.json({ error: "관리자 로그인이 필요합니다." }, { status: access.status === "signed-out" ? 401 : 403 });
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "업로드 요청을 읽을 수 없습니다." }, { status: 400 });
  }
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" ? value.trim() : "";
  };

  const id = text("id");
  if (!isDocumentId(id)) return Response.json({ error: "업로드 페이지를 다시 열어 주세요." }, { status: 400 });
  const validated = await validateDocumentFile(form.get("file"));
  if ("error" in validated) return Response.json({ error: validated.error }, { status: 400 });

  try {
    const prior = text("retry") === "1" ? await getDocumentFile(access.supabase, id) : null;
    if (text("retry") === "1" && !prior) return Response.json({ error: "기존 업로드 기록을 찾을 수 없습니다." }, { status: 404 });
    const application_id = prior ? prior.application_id : text("application_id") || null;
    const document_id = prior ? prior.document_id : text("document_id") || null;
    const kind = prior?.kind ?? text("kind");
    const title = prior?.title ?? text("title");

    if (!isDocumentKind(kind) || !title || title.length > 150 ||
      (application_id !== null && !isDocumentId(application_id)) || (document_id !== null && !isDocumentId(document_id))) {
      return Response.json({ error: "문서 유형, 제목, 연결할 문서를 확인해 주세요." }, { status: 400 });
    }

    const result = await storeDocumentFile(access.supabase, { id, application_id, kind, document_id, title }, validated);
    if ("error" in result) {
      return Response.json({
        error: result.error,
        retry: result.retryId ? DOCUMENT_ROOT + "/files/" + result.retryId : undefined,
      }, { status: 409 });
    }

    return Response.json({ href: DOCUMENT_ROOT + "/files/" + result.fileId + "?uploaded=1" });
  } catch {
    return Response.json({ error: "파일 업로드에 실패했습니다. 잠시 뒤 같은 파일로 다시 시도해 주세요." }, { status: 503 });
  }
}
