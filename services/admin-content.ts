import "server-only";
import { contentFields, sections, type ContentSection, type EditorValues } from "@/features/admin/content-fields";
import type { createRequestAdminClient } from "@/services/admin-auth";

type AdminClient = Awaited<ReturnType<typeof createRequestAdminClient>>;

export type ContentRow = {
  id: number;
  updated_at: string;
  use_yn: "Y" | "N";
  disp_yn: "Y" | "N";
  sort_order: number;
} & Record<string, unknown>;

export async function listContent(supabase: AdminClient, section: ContentSection) {
  const { table, list } = sections[section];
  const { data, error } = await supabase.from(table).select(list)
    .order("sort_order").order("id").returns<ContentRow[]>();
  if (error) throw new Error(`${sections[section].label} 목록을 불러올 수 없습니다 (${error.code || "network_error"}).`);
  return data;
}

export async function getContent(supabase: AdminClient, section: ContentSection, id: number) {
  const { data, error } = await supabase.from(sections[section].table).select("*").eq("id", id)
    .maybeSingle<ContentRow>();
  if (error) throw new Error(`항목을 불러올 수 없습니다 (${error.code || "network_error"}).`);
  return data;
}

export async function linkedProjects(supabase: AdminClient, experienceId: number) {
  const { data, error } = await supabase.from("projects").select("id, title").eq("experience_id", experienceId)
    .order("sort_order").order("id").returns<Array<{ id: number; title: string }>>();
  if (error) throw new Error(`연결 프로젝트를 불러올 수 없습니다 (${error.code || "network_error"}).`);
  return data;
}

export function editorValues(section: ContentSection, row: ContentRow | null): EditorValues {
  if (!row) return { use_yn: "Y", disp_yn: "N", sort_order: "0", ...(section === "projects" ? { category: "company" } : {}) };
  return Object.fromEntries([...contentFields[section].map(field => field.name), "use_yn", "disp_yn", "sort_order"].map((key) => {
    const value = row[key];
    if (Array.isArray(value)) return [key, value.join("\n")];
    if (typeof value === "string" && (key === "start_month" || key === "end_month")) return [key, value.slice(0, 7)];
    return [key, typeof value === "string" || typeof value === "number" ? String(value) : ""];
  }));
}
