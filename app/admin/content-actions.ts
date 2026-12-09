"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isContentSection, isRequiredIntro, sections, type ContentSection } from "@/features/admin/content-fields";
import { createRequestAdminClient, requireAdmin } from "@/services/admin-auth";
import { getContent, linkedProjects, type ContentRow } from "@/services/admin-content";
import { parseContent } from "@/services/admin-content-input";

type Reference = { id: number; revision: string };

function mutationError(section: ContentSection, error: { code: string; message: string }) {
  if (error.code === "23505") {
    return section === "projects" ? "이미 사용 중인 URL 식별자입니다." : "같은 유형의 항목이 이미 등록되어 있습니다.";
  }
  if (error.code === "23503" || error.code === "23001") {
    return section === "experiences"
      ? "이 경력에 연결된 프로젝트가 있습니다. 연결을 변경한 뒤 다시 시도해 주세요."
      : "선택한 경력이 더 이상 존재하지 않습니다.";
  }
  if (error.code === "P0001" && section === "profile") {
    if (error.message === "At most three strengths") return "핵심 역량은 최대 3개까지 등록할 수 있습니다.";
    return "필수 소개는 삭제할 수 없으며 기존 항목의 유형은 변경할 수 없습니다.";
  }
  if (error.code === "23514") return "저장 조건에 맞지 않는 항목이 있습니다. 입력과 공개 설정을 확인해 주세요.";
  return "변경사항을 저장할 수 없습니다. 잠시 뒤 다시 시도해 주세요.";
}

function refreshContent(section: ContentSection) {
  revalidatePath(`/admin/${section}`);
  if (section === "profile") revalidatePath("/");
  else revalidatePath("/work", "layout");
}

export async function saveContent(section: ContentSection, reference: Reference | null, _previous: string | null, form: FormData) {
  const { supabase } = await requireAdmin(await createRequestAdminClient(true));
  if (!isContentSection(section)) return "알 수 없는 콘텐츠 유형입니다.";

  const current = reference ? await getContent(supabase, section, reference.id) : null;
  if (reference && current?.updated_at !== reference.revision) return "항목이 변경되었습니다. 새로고침 후 다시 편집해 주세요.";

  const parsed = parseContent(section, form, current);
  if ("error" in parsed) return parsed.error ?? "입력 내용을 확인해 주세요.";
  const changes: Record<string, string | number | string[] | null> = parsed.data;
  const table = supabase.from(sections[section].table);
  const { data, error } = await (reference
    ? table.update(changes).eq("id", reference.id).eq("updated_at", reference.revision)
    : table.insert(changes)
  ).select("id").maybeSingle<{ id: number }>();

  if (error) return mutationError(section, error);
  if (!data) return "항목이 변경되었거나 이미 삭제되었습니다. 새로고침 후 다시 시도해 주세요.";
  refreshContent(section);
  redirect(`/admin/${section}/${data.id}?saved=1`);
}

export async function deleteContent(section: ContentSection, reference: Reference) {
  const { supabase } = await requireAdmin(await createRequestAdminClient(true));
  if (!isContentSection(section)) return "알 수 없는 콘텐츠 유형입니다.";

  const current: ContentRow | null = await getContent(supabase, section, reference.id);
  if (current?.updated_at !== reference.revision) return "항목이 변경되었습니다. 새로고침 후 다시 시도해 주세요.";
  if (section === "profile" && isRequiredIntro(String(current.type))) return "필수 소개 항목은 삭제할 수 없습니다.";
  if (section === "experiences") {
    const projects = await linkedProjects(supabase, reference.id);
    if (projects.length) return `연결된 프로젝트의 경력을 변경한 뒤 삭제해 주세요. (${projects.map(project => project.title).join(", ")})`;
  }

  const { data, error } = await supabase.from(sections[section].table).delete()
    .eq("id", reference.id).eq("updated_at", reference.revision).select("id").maybeSingle();

  if (error) return mutationError(section, error);
  if (!data) return "항목이 변경되었거나 이미 삭제되었습니다. 새로고침 후 다시 시도해 주세요.";
  refreshContent(section);
  redirect(`/admin/${section}?deleted=1`);
}
