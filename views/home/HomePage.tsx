import AboutSection from "@/features/profile/AboutSection";
import Link from "next/link";
import LinkFeedback from "@/common/ui/LinkFeedback";
import ProfileHero from "@/features/profile/ProfileHero";
import { getExperience, WORK_EXPERIENCE_ID } from "@/services/experiences";
import { getProjects } from "@/services/projects";
import { getSiteProfile } from "@/services/site-profile";
import { connection } from "next/server";
import { isProfileEmail, isProfileLink } from "@/lib/profile-contact";

const featuredProjects = [
  {
    slug: "shopping-platform",
    contribution: "결제 승인과 내부 처리 상태를 분리하고, Outbox로 후처리 실패 추적과 재시도를 구현했습니다.",
  },
  {
    slug: "environmental-health-platform",
    contribution: "환경 데이터 수집·집계를 확장하고, 센서 결측을 처리해 정기 보고를 자동화했습니다.",
  },
  {
    slug: "clueless",
    contribution: "코디 요청 기능의 권한·마감·채택 규칙을 Java/Spring으로 구현하고, Azure VM 배포를 담당했습니다.",
  },
];

export default async function HomePage() {
  await connection();
  const [items, experience, projects] = await Promise.all([
    getSiteProfile(),
    getExperience(WORK_EXPERIENCE_ID),
    getProjects(),
  ]);
  const featured = featuredProjects.flatMap(({ slug, contribution }) => {
    const project = projects.find((project) => project.slug === slug);
    return project ? [{ slug, title: project.title, contribution }] : [];
  });
  const aboutItems = items.filter((item) => ["intro_title", "intro", "strength"].includes(item.type));
  const email = items.find((item) => item.type === "email" && isProfileEmail(item.content));
  const links = items.filter((item) => item.type === "link" && isProfileLink(item.content));
  return (
    <>
      <ProfileHero />
      <AboutSection items={aboutItems} />
      {experience && (
        <section aria-labelledby="experience-heading" className="grid gap-3 border-t border-border py-6 md:grid-cols-[1fr_2fr] md:items-baseline md:gap-12">
          <h2 id="experience-heading" className="text-sm font-semibold text-accent">Experience</h2>
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <p className="font-semibold">{experience.company_name}</p>
            <p className="text-sm leading-6 text-muted">{experience.job_function}</p>
            <p className="text-sm leading-6 text-muted tabular-nums">{experience.period}</p>
          </div>
        </section>
      )}
      <section id="work" aria-labelledby="work-heading" className="grid gap-5 border-t border-border py-8 md:grid-cols-[1fr_2fr] md:gap-12 md:py-10">
        <h2 id="work-heading" className="text-xl font-semibold tracking-tight">Selected Projects</h2>
        <div>
          {featured.length > 0 && (
            <ul className="divide-y divide-border border-b border-border">
              {featured.map(({ slug, title, contribution }) => (
                <li key={slug} className="py-4 first:pt-0">
                  <Link
                    href={`/work/projects/${slug}`}
                    className="group grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4"
                  >
                    <div>
                      <h3 className="text-base leading-snug font-semibold tracking-tight transition-colors group-hover:text-accent group-focus-visible:text-accent sm:text-lg">{title}</h3>
                      <p className="mt-1.5 text-sm leading-6 text-muted">{contribution}</p>
                    </div>
                    <span className="text-lg leading-snug text-accent transition-transform group-hover:translate-x-0.5"><LinkFeedback>→</LinkFeedback></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/work" className="mt-3 inline-flex min-h-11 items-center gap-3 text-sm font-semibold text-accent underline-offset-4 hover:underline">
            전체 경력·프로젝트 보기 <LinkFeedback>→</LinkFeedback>
          </Link>
        </div>
      </section>
      <section id="contact" aria-labelledby="contact-heading" className="grid gap-7 border-t border-border py-12 md:grid-cols-[1fr_2fr] md:gap-12 md:pb-16">
        <h2 id="contact-heading" className="pt-1 text-[11px] font-medium tracking-[0.22em] text-muted">CONTACT</h2>
        <div>
          <p className="text-xl font-medium tracking-tight">함께 나눌 이야기를 기다립니다.</p>
          {email && <a
            href={`mailto:${email.content}`}
            className="mt-5 inline-flex min-h-11 items-center text-lg text-accent underline decoration-accent/30 underline-offset-8 transition-colors hover:decoration-accent sm:text-xl"
          >
            {email.content}
          </a>}
          {links.length > 0 && <ul className="mt-5 flex flex-wrap gap-x-7 gap-y-2 text-sm text-muted">
            {links.map(({ id, label, content }) => (
              <li key={id}>
                <a
                  href={content}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 transition-colors hover:text-accent"
                >
                  {label}
                  <span aria-hidden="true">↗</span>
                  <span className="sr-only"> (새 탭에서 열기)</span>
                </a>
              </li>
            ))}
          </ul>}
          {!email && links.length === 0 && <p className="mt-5 text-sm text-muted">공개된 연락처가 없습니다.</p>}
        </div>
      </section>
    </>
  );
}
