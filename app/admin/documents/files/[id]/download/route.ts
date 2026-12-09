import { getAdminAccess } from "@/services/admin-auth";
import { DOCUMENT_BUCKET, fileMime, isDocumentId } from "@/features/documents/document-model";
import { getDocumentFile } from "@/services/admin-documents";

export async function GET(_request: Request, { params }: RouteContext<"/admin/documents/files/[id]/download">) {
  const access = await getAdminAccess();
  if (access.status === "signed-out") return new Response(null, { status: 401 });
  if (access.status !== "admin") return new Response(null, { status: 403 });

  const { id } = await params;
  const file = isDocumentId(id) ? await getDocumentFile(access.supabase, id) : null;
  if (!file || file.state !== "ready") return new Response(null, { status: 404 });

  const { data, error } = await access.supabase.storage.from(DOCUMENT_BUCKET).download(file.object_path);
  if (error) return new Response("파일을 내려받을 수 없습니다.", { status: 502 });
  const filename = encodeURIComponent(file.original_name).replace(/['()*]/g, char => "%" + char.charCodeAt(0).toString(16));

  return new Response(data.stream(), {
    headers: {
      "Content-Type": fileMime[file.extension],
      "Content-Length": String(data.size),
      "Content-Disposition": `attachment; filename="document.${file.extension}"; filename*=UTF-8''${filename}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
