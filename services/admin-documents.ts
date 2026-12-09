import "server-only";
import type { createRequestAdminClient } from "@/services/admin-auth";
import type {
  Application, ApplicationDocument, ContentSource, DocumentFile, DocumentFileSummary, DocumentSummary,
} from "@/features/documents/document-model";

export type DocumentClient = Awaited<ReturnType<typeof createRequestAdminClient>>;

export const documentColumns = "id,application_id,kind,title,updated_at";
export const fileColumns = documentColumns + ",document_id,original_name,extension,byte_size,state";
const applicationColumns = "id,company,job_title,posting_url,updated_at";

export async function listApplications(supabase: DocumentClient) {
  const { data, error } = await supabase.from("document_applications").select(applicationColumns)
    .order("created_at", { ascending: false }).returns<Application[]>();
  if (error) throw new Error("지원처 목록을 불러오지 못했습니다.");
  return data;
}

export async function getApplication(supabase: DocumentClient, id: string) {
  const { data, error } = await supabase.from("document_applications").select(applicationColumns).eq("id", id).maybeSingle<Application>();
  if (error) throw new Error("지원처를 불러오지 못했습니다.");
  return data;
}

export async function listScope(supabase: DocumentClient, applicationId: string | null) {
  const docs = supabase.from("application_documents").select(documentColumns).order("updated_at", { ascending: false });
  const files = supabase.from("document_files").select(fileColumns).order("created_at", { ascending: false });
  const [documents, uploads] = await Promise.all([
    (applicationId ? docs.eq("application_id", applicationId) : docs.is("application_id", null)).returns<DocumentSummary[]>(),
    (applicationId ? files.eq("application_id", applicationId) : files.is("application_id", null)).returns<DocumentFileSummary[]>(),
  ]);
  if (documents.error || uploads.error) throw new Error("문서와 파일 목록을 불러오지 못했습니다.");
  return { documents: documents.data, files: uploads.data };
}

export async function getDocument(supabase: DocumentClient, id: string) {
  const { data, error } = await supabase.from("application_documents").select(documentColumns + ",body_markdown").eq("id", id).maybeSingle<ApplicationDocument>();
  if (error) throw new Error("문서를 불러오지 못했습니다.");
  return data;
}

export async function getDocumentFile(supabase: DocumentClient, id: string) {
  const { data, error } = await supabase.from("document_files").select(fileColumns + ",object_path,sha256").eq("id", id).maybeSingle<DocumentFile>();
  if (error) throw new Error("파일을 불러오지 못했습니다.");
  return data;
}

export async function listDocumentSources(supabase: DocumentClient): Promise<ContentSource[]> {
  const [experiences, projects] = await Promise.all([
    supabase.from("experiences").select("id,company_name").order("sort_order"),
    supabase.from("projects").select("id,title").order("sort_order"),
  ]);
  if (experiences.error || projects.error) throw new Error("가져올 경력과 프로젝트를 불러오지 못했습니다.");
  return [
    ...experiences.data.map(row => ({ key: "experience:" + row.id, label: "경력 · " + row.company_name })),
    ...projects.data.map(row => ({ key: "project:" + row.id, label: "프로젝트 · " + row.title })),
  ];
}

type ExperienceSource = {
  id: number;
  company_name: string;
  start_month: string;
  end_month: string | null;
  department: string | null;
  position: string | null;
  job_function: string;
  summary: string | null;
};
type ProjectSource = {
  id: number;
  title: string;
  role: string;
  summary: string;
  technologies: string[];
  highlights: string[];
};

export async function copyDocumentSources(supabase: DocumentClient, keys: string[]) {
  if (keys.length > 50 || keys.some(key => !/^(experience|project):[1-9]\d{0,14}$/.test(key))) return null;
  const ids = (kind: string) => keys.filter(key => key.startsWith(kind + ":")).map(key => Number(key.split(":")[1]));
  const experienceIds = ids("experience");
  const projectIds = ids("project");
  const [experiences, projects] = await Promise.all([
    experienceIds.length
      ? supabase.from("experiences").select("id,company_name,start_month,end_month,department,position,job_function,summary")
        .in("id", experienceIds).returns<ExperienceSource[]>()
      : { data: [], error: null },
    projectIds.length
      ? supabase.from("projects").select("id,title,role,summary,technologies,highlights")
        .in("id", projectIds).returns<ProjectSource[]>()
      : { data: [], error: null },
  ]);
  if (experiences.error || projects.error) return null;
  const snippets = new Map<string, string>();

  for (const row of experiences.data) {
    const dates = row.start_month.slice(0, 7) + " ~ " + (row.end_month?.slice(0, 7) ?? "재직 중");
    snippets.set("experience:" + row.id, [
      "### " + row.company_name, dates,
      [row.department, row.position, row.job_function].filter(Boolean).join(" · "), row.summary,
    ].filter(Boolean).join("\n\n"));
  }
  for (const row of projects.data) {
    snippets.set("project:" + row.id, [
      "### " + row.title, row.summary, "담당 역할 · " + row.role,
      row.technologies.length ? "사용 기술 · " + row.technologies.join(", ") : "",
      row.highlights.map(line => "- " + line).join("\n"),
    ].filter(Boolean).join("\n\n"));
  }
  if (keys.some(key => !snippets.has(key))) return null;
  return [...new Set(keys)].map(key => snippets.get(key)).join("\n\n");
}
