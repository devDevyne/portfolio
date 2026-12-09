export const sections = {
  projects: { label: "프로젝트", item: "프로젝트", table: "projects", list: "id, title, slug, category, experience_id, use_yn, disp_yn, sort_order" },
  experiences: { label: "회사 경력", item: "경력", table: "experiences", list: "id, company_name, start_month, end_month, use_yn, disp_yn, sort_order" },
  profile: { label: "프로필", item: "프로필 항목", table: "site_profile", list: "id, type, label, content, use_yn, disp_yn, sort_order" },
} as const;

export type ContentSection = keyof typeof sections;
export type EditorValues = Record<string, string>;
export type EditorField = {
  name: string;
  label: string;
  kind?: "textarea" | "month" | "number" | "checkbox" | "select";
  required?: boolean;
  maxLength?: number;
  min?: number;
  max?: number;
  options?: Array<{ value: string; label: string }>;
  hint?: string;
  wide?: boolean;
};

export const profileTypes = {
  intro_title: "소개 제목",
  intro: "자기소개",
  strength: "핵심 역량",
  email: "이메일",
  link: "외부 링크",
} as const;

export function isContentSection(value: string): value is ContentSection {
  return Object.hasOwn(sections, value);
}

export function isProfileType(value: string): value is keyof typeof profileTypes {
  return Object.hasOwn(profileTypes, value);
}

export function isRequiredIntro(type: string) {
  return type === "intro" || type === "intro_title";
}

export const sortField: EditorField = { name: "sort_order", label: "표시 순서", kind: "number", min: 0, max: 2_147_483_647, required: true };
export const publicationFields: EditorField[] = [
  { name: "use_yn", label: "사용", kind: "checkbox" },
  { name: "disp_yn", label: "사이트에 공개", kind: "checkbox" },
];

const projectPeriod: EditorField[] = [
  { name: "start_month", label: "시작 연월", kind: "month", required: true },
  { name: "end_month", label: "종료 연월", kind: "month", hint: "진행 중이면 비워 두세요." },
];

export const projectFields: EditorField[] = [
  { name: "title", label: "프로젝트명", required: true, maxLength: 100 },
  { name: "slug", label: "URL 식별자", required: true, maxLength: 100, hint: "영문 소문자, 숫자, 하이픈을 사용하세요. 수정하면 상세 URL이 바뀝니다." },
  { name: "category", label: "프로젝트 구분", kind: "select", required: true, options: [
    { value: "company", label: "회사 프로젝트" }, { value: "personal", label: "개인 프로젝트" },
  ] },
  { name: "experience_id", label: "연결 경력", kind: "select", required: true },
  ...projectPeriod,
  { name: "role", label: "담당 역할", required: true, maxLength: 200 },
  { name: "summary", label: "요약", kind: "textarea", wide: true, required: true },
  { name: "technologies", label: "사용 기술", kind: "textarea", hint: "한 줄에 하나씩 입력하세요." },
  { name: "highlights", label: "핵심 기여", kind: "textarea", hint: "한 줄에 하나씩 입력하세요." },
  { name: "body_markdown", label: "Markdown 본문", kind: "textarea", wide: true, required: true },
];

export const experienceFields: EditorField[] = [
  { name: "company_name", label: "회사명", required: true, maxLength: 50 },
  { name: "job_function", label: "수행 직무", required: true, maxLength: 50 },
  { name: "department", label: "소속", maxLength: 50 },
  { name: "position", label: "직책", maxLength: 50 },
  { name: "start_month", label: "입사 연월", kind: "month", required: true },
  { name: "end_month", label: "퇴사 연월", kind: "month", hint: "재직 중이면 비워 두세요." },
  { name: "summary_title", label: "경력 요약 제목", maxLength: 200, wide: true },
  { name: "summary", label: "경력 요약 본문", kind: "textarea", wide: true },
];

export const profileFields: EditorField[] = [
  { name: "type", label: "항목 유형", kind: "select", required: true },
  { name: "label", label: "표시 이름", maxLength: 30 },
  { name: "content", label: "내용", kind: "textarea", wide: true, required: true },
];

export const contentFields = { projects: projectFields, experiences: experienceFields, profile: profileFields };
