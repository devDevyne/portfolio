import { contentFields, isProfileType, isRequiredIntro, sortField, type ContentSection } from "@/features/admin/content-fields";
import { isProfileEmail, isProfileLink } from "@/lib/profile-contact";
import type { ContentRow } from "@/services/admin-content";

export function contentId(value: string) {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

const monthPattern = /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/;

export function parseContent(section: ContentSection, form: FormData, previous: ContentRow | null) {
  const values: Record<string, string> = {};
  const type = previous && section === "profile" ? String(previous.type) : String(form.get("type") ?? "");
  const requiredIntro = section === "profile" && isRequiredIntro(type);
  const personalProject = section === "projects" && form.get("category") === "personal";

  for (const field of [...contentFields[section], sortField]) {
    if (requiredIntro && (field.name === "label" || field.name === "sort_order")) continue;
    if (personalProject && field.name === "experience_id") continue;
    const raw = field.name === "type" ? type : form.get(field.name) ?? "";
    const value = typeof raw === "string" ? raw.trim() : "";
    if (field.required && !value) return { error: `${field.label} 항목을 입력해 주세요.` } as const;
    if (field.maxLength && Array.from(value).length > field.maxLength) {
      return { error: `${field.label} 항목은 ${field.maxLength}자까지 입력할 수 있습니다.` } as const;
    }
    values[field.name] = value;
  }

  const order = requiredIntro ? 0 : Number(values.sort_order);
  if (!requiredIntro && (!/^\d+$/.test(values.sort_order) || !Number.isInteger(order) || order > 2_147_483_647)) {
    return { error: "표시 순서는 0 이상의 정수로 입력해 주세요." } as const;
  }
  const flags = {
    use_yn: requiredIntro || form.get("use_yn") === "Y" ? "Y" : "N",
    disp_yn: requiredIntro || (previous && form.get("disp_yn") === "Y") ? "Y" : "N",
    sort_order: order,
  };

  if (section === "profile") {
    if (!isProfileType(type)) return { error: "항목 유형을 선택해 주세요." } as const;
    if ((type === "strength" || type === "link") && !values.label) {
      return { error: "핵심 역량과 외부 링크에는 표시 이름이 필요합니다." } as const;
    }
    if (type === "strength" && (order < 1 || order > 3)) {
      return { error: "핵심 역량의 표시 순서는 1~3으로 입력해 주세요." } as const;
    }
    if (type === "email" && !isProfileEmail(values.content)) return { error: "유효한 이메일 주소를 입력해 주세요." } as const;
    if (type === "link" && !isProfileLink(values.content)) return { error: "https://로 시작하는 링크를 입력해 주세요." } as const;
    return { data: { ...flags, type, label: requiredIntro ? null : values.label || null, content: values.content } } as const;
  }

  const { start_month, end_month } = values;
  if (!monthPattern.test(start_month) || (end_month && (!monthPattern.test(end_month) || end_month < start_month))) {
    return { error: "연월을 확인해 주세요. 종료 연월은 시작 연월보다 빠를 수 없습니다." } as const;
  }
  const timeline = { start_month: start_month + "-01", end_month: end_month ? end_month + "-01" : null };

  if (section === "experiences") {
    return { data: {
      ...flags, ...timeline,
      company_name: values.company_name, job_function: values.job_function,
      department: values.department || null, position: values.position || null,
      summary_title: values.summary_title || null, summary: values.summary || null,
    } } as const;
  }

  const { category, slug } = values;
  if (category !== "personal" && category !== "company") return { error: "프로젝트 구분을 선택해 주세요." } as const;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return { error: "URL 식별자는 영문 소문자, 숫자, 단어 사이의 하이픈으로 입력해 주세요." } as const;
  const experienceId = category === "company" ? contentId(values.experience_id) : null;
  if (category === "company" && !experienceId) return { error: "회사 프로젝트에 연결할 경력을 선택해 주세요." } as const;

  const lines = (value: string) => value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  return { data: {
    ...flags, ...timeline, category, slug, experience_id: experienceId,
    title: values.title, summary: values.summary, role: values.role,
    technologies: lines(values.technologies), highlights: lines(values.highlights),
    body_markdown: String(form.get("body_markdown")),
  } } as const;
}
