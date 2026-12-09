import Link from "next/link";
import type { ContentRow } from "@/services/admin-content";
import { profileTypes, type ContentSection } from "./content-fields";
import { WORK_EXPERIENCE_ID } from "@/services/experiences";

export function contentIsPublic(row?: ContentRow) {
  return row?.use_yn === "Y" && row.disp_yn === "Y";
}

export function contentTitle(section: ContentSection, row: ContentRow) {
  if (section === "projects") return String(row.title);
  if (section === "experiences") return String(row.company_name);
  return row.label ? String(row.label) : profileTypes[row.type as keyof typeof profileTypes];
}

export default function ContentList({ section, rows, experiences }: {
  section: ContentSection;
  rows: ContentRow[];
  experiences: ContentRow[];
}) {
  if (!rows.length) return <p className="border-t border-border py-8 text-sm text-muted">등록된 항목이 없습니다.</p>;

  const companies = new Map(experiences.map(row => [row.id, row]));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[28rem] text-left text-sm">
        <thead className="border-y border-border text-xs text-muted">
          <tr><th scope="col" className="py-3 pr-4 font-medium">항목</th>
            <th scope="col" className="w-36 py-3 pr-4 font-medium">공개 상태</th>
            <th scope="col" className="w-16 py-3 text-right font-medium">순서</th></tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const company = companies.get(Number(row.experience_id));
            const companyHidden = section === "projects" && row.category === "company" && !contentIsPublic(company);
            const status = row.use_yn === "N" ? "사용 안 함" : row.disp_yn === "N" ? "비공개" : companyHidden ? "연결 경력 비공개" : "공개";
            const detail = section === "projects"
              ? [row.category === "personal" ? "개인 프로젝트" : company?.company_name, row.slug].filter(Boolean).join(" · ")
              : section === "experiences"
                ? [String(row.start_month).slice(0, 7), row.end_month ? String(row.end_month).slice(0, 7) : "재직 중", row.id === WORK_EXPERIENCE_ID ? "공개 경력 페이지 연결" : ""].filter(Boolean).join(" · ")
                : profileTypes[row.type as keyof typeof profileTypes];

            return (
              <tr key={row.id} className="border-b border-border">
                <td className="py-3 pr-4">
                  <Link href={`/admin/${section}/${row.id}`} className="inline-flex min-h-11 items-center font-semibold hover:text-accent hover:underline">
                    {contentTitle(section, row)}
                  </Link>
                  {detail && <p className="text-xs text-muted">{detail}</p>}
                </td>
                <td className={`py-3 pr-4 ${status === "공개" ? "text-accent" : "text-muted"}`}>{status}</td>
                <td className="py-3 text-right tabular-nums text-muted">{row.sort_order}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
