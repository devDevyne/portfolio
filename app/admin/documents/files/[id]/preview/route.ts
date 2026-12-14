import { DOCUMENT_BUCKET, MAX_DOCUMENT_FILE, isDocumentId } from "@/features/documents/document-model";
import { getAdminAccess } from "@/services/admin-auth";
import { getDocumentFile } from "@/services/admin-documents";
import { renderDocxPreview, validatePdfPreview } from "@/services/document-file-preview";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; sandbox",
};

export async function GET(_request: Request, { params }: RouteContext<"/admin/documents/files/[id]/preview">) {
  const access = await getAdminAccess();
  if (access.status === "signed-out") return new Response(null, { status: 401, headers });
  if (access.status !== "admin") return new Response(null, { status: 403, headers });

  const { id } = await params;
  const file = isDocumentId(id) ? await getDocumentFile(access.supabase, id) : null;
  if (!file || file.state !== "ready") return new Response(null, { status: 404, headers });

  const { data, error } = await access.supabase.storage.from(DOCUMENT_BUCKET).download(file.object_path);
  if (error || !data) return new Response(null, { status: 502, headers });
  if (!data.size || data.size > MAX_DOCUMENT_FILE) return new Response(null, { status: 422, headers });

  try {
    const bytes = await data.arrayBuffer();
    if (file.extension === "pdf") {
      await validatePdfPreview(bytes);
      return new Response(data, {
        headers: { ...headers, "Content-Type": "application/pdf", "Content-Disposition": "inline" },
      });
    }
    return Response.json({ html: await renderDocxPreview(bytes) }, { headers });
  } catch {
    return new Response(null, { status: 422, headers });
  }
}
