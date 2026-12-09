import "server-only";
import { createHash } from "node:crypto";
import { DOCUMENT_BUCKET, MAX_DOCUMENT_FILE, fileMime, type DocumentFile, type DocumentKind } from "@/features/documents/document-model";
import { fileColumns, getDocumentFile, type DocumentClient } from "@/services/admin-documents";

function isDocx(buffer: Buffer) {
  if (buffer.length < 22 || buffer.readUInt32LE(0) !== 0x04034b50) return false;

  // Inspect the bounded ZIP directory without extracting any entries.
  const earliest = Math.max(0, buffer.length - 65557);
  let end = buffer.length - 22;
  while (end >= earliest) {
    if (buffer.readUInt32LE(end) === 0x06054b50 && end + 22 + buffer.readUInt16LE(end + 20) === buffer.length) break;
    end--;
  }
  if (end < earliest || buffer.readUInt16LE(end + 4) !== 0 || buffer.readUInt16LE(end + 6) !== 0) return false;
  const count = buffer.readUInt16LE(end + 10);
  const directorySize = buffer.readUInt32LE(end + 12);
  let entry = buffer.readUInt32LE(end + 16);
  if (entry + directorySize !== end || count !== buffer.readUInt16LE(end + 8)) return false;

  const required = new Set(["[Content_Types].xml", "_rels/.rels", "word/document.xml"]);
  for (let index = 0; index < count; index++) {
    if (entry + 46 > end || buffer.readUInt32LE(entry) !== 0x02014b50) return false;
    const size = buffer.readUInt16LE(entry + 28);
    const next = entry + 46 + size + buffer.readUInt16LE(entry + 30) + buffer.readUInt16LE(entry + 32);
    if (next > end) return false;
    const name = buffer.toString("utf8", entry + 46, entry + 46 + size);
    if (required.has(name)) {
      const local = buffer.readUInt32LE(entry + 42);
      if (local + 30 > entry || buffer.readUInt32LE(local) !== 0x04034b50) return false;
      if ((buffer.readUInt16LE(entry + 8) & 1) !== 0 || buffer.readUInt32LE(entry + 24) === 0) return false;
      required.delete(name);
    }
    entry = next;
  }
  return entry === end && required.size === 0;
}

function digest(bytes: Uint8Array) {
  return createHash("sha256").update(bytes).digest("hex");
}

export async function validateDocumentFile(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || !file.size) return { error: "업로드할 파일을 선택해 주세요." } as const;
  if (file.size > MAX_DOCUMENT_FILE) return { error: "파일은 4MB 이하만 업로드할 수 있습니다." } as const;
  const original_name = file.name.replace(/[\u0000-\u001f\u007f]/g, "").split(/[\\/]/).at(-1)?.trim() ?? "";
  const extension = original_name.split(".").at(-1)?.toLowerCase();
  if (!original_name || original_name.length > 255 || !original_name.includes(".") || (extension !== "pdf" && extension !== "docx")) {
    return { error: "파일명은 255자 이내의 PDF 또는 DOCX여야 합니다." } as const;
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const valid = extension === "pdf"
    ? /^%PDF-[12]\.\d/.test(bytes.toString("ascii", 0, 8)) && bytes.subarray(-4096).includes("%%EOF")
    : isDocx(bytes);
  if (!valid) return { error: "파일 내용이 PDF 또는 DOCX 형식과 일치하지 않습니다." } as const;

  return { bytes, original_name, extension, byte_size: file.size, sha256: digest(bytes) } as const;
}

type ValidatedFile = Exclude<Awaited<ReturnType<typeof validateDocumentFile>>, { error: string }>;
type UploadDetails = { id: string; application_id: string | null; kind: DocumentKind; document_id: string | null; title: string };

export async function storeDocumentFile(supabase: DocumentClient, details: UploadDetails, validated: ValidatedFile) {
  const { bytes, ...metadata } = validated;
  const projection = fileColumns + ",object_path,sha256";
  let file = await getDocumentFile(supabase, details.id);
  if (!file) {
    const insert = await supabase.from("document_files").insert({ ...details, ...metadata }).select(projection).single<DocumentFile>();
    if (insert.error && insert.error.code !== "23505") {
      return { error: insert.error.code === "23503"
        ? "연결 문서와 지원처를 다시 확인해 주세요."
        : "파일 정보를 저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요." } as const;
    }
    file = insert.data ?? await getDocumentFile(supabase, details.id);
  }
  if (!file || file.application_id !== details.application_id || file.kind !== details.kind || file.sha256 !== metadata.sha256) {
    return { error: "이 업로드 요청에 사용된 원본과 다릅니다. 같은 파일을 선택하거나 새로 등록해 주세요." } as const;
  }
  if (file.state === "ready") return { fileId: file.id } as const;
  if (file.state === "deleting") return { error: "삭제 중인 파일입니다. 새 파일로 등록해 주세요." } as const;

  const bucket = supabase.storage.from(DOCUMENT_BUCKET);
  const upload = await bucket.upload(file.object_path, bytes, { contentType: fileMime[file.extension], cacheControl: "0", upsert: false });
  if (upload.error) {
    // A previous attempt may have uploaded successfully before its response was lost.
    const existing = await bucket.download(file.object_path);
    if (existing.error || existing.data.size !== file.byte_size ||
      digest(new Uint8Array(await existing.data.arrayBuffer())) !== file.sha256) {
      return { error: "파일 업로드를 완료하지 못했습니다. 같은 파일로 다시 시도할 수 있습니다.", retryId: file.id } as const;
    }
  }

  const result = await supabase.from("document_files").update({ state: "ready" }).eq("id", file.id)
    .eq("state", "pending").select("id").maybeSingle<{ id: string }>();
  if (result.error) return { error: "파일 업로드 상태를 저장하지 못했습니다. 다시 시도해 주세요.", retryId: file.id } as const;
  if (result.data) return { fileId: result.data.id } as const;

  const current = await getDocumentFile(supabase, file.id);
  if (current?.state === "ready") return { fileId: file.id } as const;
  return { error: "파일이 삭제 중이거나 이미 삭제되었습니다." } as const;
}

export async function deleteStoredDocumentFile(supabase: DocumentClient, file: DocumentFile) {
  // Persist the deletion request before removing the object so a retry has its path.
  if (file.state !== "deleting") {
    const { error } = await supabase.from("document_files").update({ state: "deleting" })
      .eq("id", file.id).neq("state", "deleting");
    if (error) return "파일 삭제 상태를 저장하지 못했습니다. 다시 시도해 주세요.";
  }

  const { error: removeError } = await supabase.storage.from(DOCUMENT_BUCKET).remove([file.object_path]);
  if (removeError) return "저장소에서 파일을 삭제하지 못했습니다. 다시 시도해 주세요.";

  const { error } = await supabase.from("document_files").delete().eq("id", file.id).eq("state", "deleting");
  return error ? "파일 정보를 정리하지 못했습니다. 다시 시도해 주세요." : null;
}
