import Link from "next/link";
import { ResultNotice } from "@/common/ui/Feedback";
import { notFound } from "next/navigation";
import { deleteContent, saveContent } from "@/app/admin/content-actions";
import ContentEditor, { DeleteContentForm } from "@/features/admin/ContentEditor";
import ContentList, { contentIsPublic, contentTitle } from "@/features/admin/ContentList";
import ContentNavigation, { contentButton, primaryContentButton } from "@/features/admin/ContentNavigation";
import { isContentSection, isRequiredIntro, profileTypes, sections } from "@/features/admin/content-fields";
import { requireAdmin } from "@/services/admin-auth";
import { editorValues, getContent, linkedProjects, listContent } from "@/services/admin-content";
import { contentId } from "@/services/admin-content-input";
import { WORK_EXPERIENCE_ID } from "@/services/experiences";

export default async function ContentPage({ params, searchParams }: PageProps<"/admin/[section]/[[...entry]]">) {
  const { supabase } = await requireAdmin();
  const { section, entry = [] } = await params;
  if (!isContentSection(section) || entry.length > 1) notFound();

  const { label, item } = sections[section];
  const root = `/admin/${section}`;
  const status = await searchParams;
  const list = entry.length === 0;
  const creating = entry[0] === "new";
  const id = list || creating ? null : contentId(entry[0]);
  if (!list && !creating && id === null) notFound();

  const [rows, row, experiences, profile, dependencies] = await Promise.all([
    list ? listContent(supabase, section) : [],
    id ? getContent(supabase, section, id) : null,
    section === "projects" ? listContent(supabase, "experiences") : [],
    creating && section === "profile" ? listContent(supabase, "profile") : [],
    section === "experiences" && id ? linkedProjects(supabase, id) : [],
  ]);
  if (id && !row) notFound();
  const reference = row ? { id: row.id, revision: row.updated_at } : null;
  const title = list ? label : creating ? `${item} 등록` : `${item} 편집`;
  const requiredIntro = section === "profile" && row && isRequiredIntro(String(row.type));
  const fields = editorValues(section, row);
  const company = experiences.find(experience => experience.id === row?.experience_id);
  const publicProject = row && section === "projects" && contentIsPublic(row)
    && (row.category === "personal" || contentIsPublic(company));
  const profileChoices = (Object.keys(profileTypes) as Array<keyof typeof profileTypes>).filter(type => {
    if (isRequiredIntro(type)) return !profile.some(entry => entry.type === type);
    if (type === "strength") return profile.filter(entry => entry.type === type).length < 3;
    return true;
  });

  return (
    <section aria-labelledby="content-title" className="space-y-7">
      <Link href="/admin" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-accent">관리자 홈</Link>
      <ContentNavigation active={section} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 id="content-title" className="text-3xl font-semibold tracking-tight">{title}</h1>
          {row && <p className="mt-2 text-sm text-muted">{contentTitle(section, row)}</p>}
        </div>
        <Link href={list ? `${root}/new` : root} className={list ? primaryContentButton : contentButton}>
          {list ? `${item} 등록` : "목록으로"}
        </Link>
      </div>

      {list && section === "experiences" && (
        <p className="text-sm leading-6 text-muted">공개 경력 페이지에는 현재 지정된 회사가 표시됩니다. 연결된 회사 프로젝트는 경력과 프로젝트가 모두 공개 상태일 때 공개됩니다.</p>
      )}
      {list && section === "profile" && (
        <p className="text-sm leading-6 text-muted">필수 소개 제목과 본문은 편집할 수 있습니다. 핵심 역량은 최대 3개까지 등록할 수 있습니다.</p>
      )}
      {list && status.deleted === "1" && <ResultNotice>항목을 삭제했습니다.</ResultNotice>}
      {publicProject && (
        <Link href={`/work/projects/${row.slug}`} className="inline-flex min-h-11 items-center text-sm text-accent underline underline-offset-4">공개 상세 보기</Link>
      )}
      {row?.id === WORK_EXPERIENCE_ID && section === "experiences" && (
        <p className="text-sm text-muted">공개 경력 페이지에 연결된 회사입니다.</p>
      )}
      {list
        ? <ContentList section={section} rows={rows} experiences={experiences} />
        : <ContentEditor
            key={`${section}:${entry[0]}:${row?.updated_at ?? ""}`}
            section={section}
            existing={Boolean(row)}
            initial={fields}
            experiences={experiences.map(experience => ({
              value: String(experience.id),
              label: `${experience.company_name}${contentIsPublic(experience) ? "" : " (비공개)"}`,
            }))}
            availableProfileTypes={profileChoices}
            saved={status.saved === "1"}
            save={saveContent.bind(null, section, reference)}
          />}

      {dependencies.length > 0 && (
        <aside aria-label="경력 삭제 조건" className="border-t border-border pt-5">
          <p className="text-sm text-muted">아래 프로젝트의 연결을 변경한 뒤 이 경력을 삭제할 수 있습니다.</p>
          <ul className="mt-3 space-y-2 text-sm">
            {dependencies.map(project => <li key={project.id}>
              <Link href={`/admin/projects/${project.id}`} className="text-accent underline underline-offset-4">{project.title}</Link>
            </li>)}
          </ul>
        </aside>
      )}
      {reference && !requiredIntro && dependencies.length === 0 && (
        <DeleteContentForm remove={deleteContent.bind(null, section, reference)} />
      )}
    </section>
  );
}
