"use client";

import dynamic from "next/dynamic";
import { useActionState, useState, type ChangeEvent } from "react";
import { primaryContentButton } from "./ContentNavigation";
import { contentFields, isRequiredIntro, profileTypes, publicationFields, sortField, type ContentSection, type EditorField, type EditorValues } from "./content-fields";

const ProjectMarkdown = dynamic(() => import("@/features/work/ProjectMarkdown"), {
  loading: () => <p className="text-sm text-muted">미리보기를 불러오는 중…</p>,
});
const control = "mt-2 w-full rounded-sm border border-border bg-background px-3 py-2 text-base";

type Action = (previous: string | null, form: FormData) => Promise<string | null>;

function Field({ field, value, onChange }: {
  field: EditorField;
  value: string;
  onChange: (value: string) => void;
}) {
  const { name, label, kind, options, required, hint } = field;
  const id = `field-${name}`;
  const describedBy = hint ? `${id}-hint` : undefined;
  const change = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => onChange(event.target.value);

  if (kind === "checkbox") {
    return <label className="flex min-h-11 items-center gap-3 text-sm">
      <input type="checkbox" name={name} value="Y" checked={value === "Y"} onChange={event => onChange(event.target.checked ? "Y" : "N")} className="size-4 accent-accent" />
      {label}
    </label>;
  }

  return (
    <div className={field.wide ? "sm:col-span-2" : undefined}>
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      {kind === "textarea"
        ? <textarea id={id} name={name} value={value} onChange={change} required={required} aria-describedby={describedBy}
            rows={name === "body_markdown" ? 16 : 4} className={`${control} ${name === "body_markdown" ? "font-mono" : ""}`} />
        : kind === "select"
          ? <select id={id} name={name} value={value} onChange={change} required={required} aria-describedby={describedBy} className={control}>
              <option value="">선택해 주세요</option>
              {options?.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          : <input id={id} name={name} value={value} onChange={change} required={required} aria-describedby={describedBy}
              type={kind ?? "text"} placeholder={kind === "month" ? "YYYY-MM" : undefined}
              maxLength={field.maxLength} min={field.min} max={field.max} className={control} />}
      {hint && <p id={describedBy} className="mt-1.5 text-xs leading-5 text-muted">{hint}</p>}
    </div>
  );
}

export default function ContentEditor({ section, existing, initial, experiences, availableProfileTypes, saved, save }: {
  section: ContentSection;
  existing: boolean;
  initial: EditorValues;
  experiences: Array<{ value: string; label: string }>;
  availableProfileTypes: Array<keyof typeof profileTypes>;
  saved: boolean;
  save: Action;
}) {
  const [values, setValues] = useState(initial);
  const [preview, setPreview] = useState(false);
  const [edited, setEdited] = useState(false);
  const [error, action, pending] = useActionState(save, null);
  const requiredIntro = section === "profile" && isRequiredIntro(values.type);
  const strength = section === "profile" && values.type === "strength";
  const fields = contentFields[section].filter(({ name }) => {
    if (name === "experience_id") return values.category === "company";
    if (name === "label") return !requiredIntro;
    if (name === "type") return !existing;
    return true;
  });
  const options = availableProfileTypes.map(value => ({ value, label: profileTypes[value] }));

  function change(field: string, value: string) {
    setEdited(true);
    setValues(current => ({
      ...current,
      [field]: value,
      ...(field === "type" && value === "strength" && Number(current.sort_order) === 0 ? { sort_order: "1" } : {}),
    }));
  }

  return (
    <form action={action} aria-busy={pending} className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        {existing && section === "profile" && <p className="sm:col-span-2 text-sm text-muted">유형 · {profileTypes[values.type as keyof typeof profileTypes]}</p>}
        {fields.map(field => {
          let configured = field;
          if (field.name === "experience_id") configured = { ...field, options: experiences, hint: "연결 경력이 공개되어야 회사 프로젝트가 공개됩니다." };
          if (field.name === "type") configured = { ...field, options };
          if (field.name === "label") configured = { ...field, required: strength || values.type === "link" };
          return <Field key={field.name} field={configured} value={values[field.name] ?? ""} onChange={value => change(field.name, value)} />;
        })}
        {!requiredIntro && <Field field={strength ? { ...sortField, min: 1, max: 3 } : sortField}
          value={values.sort_order ?? "0"} onChange={value => change("sort_order", value)} />}
      </div>
      {section === "projects" && (
        <div>
          <button type="button" aria-expanded={preview} aria-controls="markdown-preview" onClick={() => setPreview(!preview)}
            className="min-h-11 text-sm font-medium text-accent underline underline-offset-4">
            {preview ? "Markdown 미리보기 닫기" : "Markdown 미리보기"}
          </button>
          {preview && <div id="markdown-preview" className="project-prose mt-3 border border-border p-5">
            {values.body_markdown?.trim() ? <ProjectMarkdown content={values.body_markdown} /> : <p>본문을 입력해 주세요.</p>}
          </div>}
        </div>
      )}
      <div className="border-y border-border py-3">
        {requiredIntro ? <p className="text-sm text-muted">필수 소개 항목은 항상 공개됩니다.</p> : (
          <>
            {publicationFields.filter(field => existing || field.name === "use_yn").map(field =>
              <Field key={field.name} field={field} value={values[field.name]} onChange={value => change(field.name, value)} />)}
            <p className="text-xs leading-5 text-muted">{existing ? "사용과 공개가 모두 선택된 항목이 공개 조회에 표시됩니다." : "처음 저장하면 비공개로 등록됩니다. 편집 화면에서 공개할 수 있습니다."}</p>
          </>
        )}
      </div>
      {saved && !edited && !error && <p role="status" className="text-sm text-accent">저장했습니다.</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={pending} className={primaryContentButton}>{pending ? "저장 중…" : "저장"}</button>
    </form>
  );
}

export function DeleteContentForm({ remove }: { remove: Action }) {
  const [error, action, pending] = useActionState(remove, null);
  return (
    <details className="border-t border-border pt-5">
      <summary className="w-fit cursor-pointer text-sm font-medium text-red-700">항목 삭제</summary>
      <form action={action} className="mt-4 space-y-3">
        <p className="text-sm text-muted">삭제한 항목은 복구할 수 없습니다.</p>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={pending} className="min-h-11 rounded-sm border border-red-700 px-4 text-sm font-medium text-red-700 disabled:opacity-60">
          {pending ? "삭제 중…" : "삭제 확인"}
        </button>
      </form>
    </details>
  );
}
