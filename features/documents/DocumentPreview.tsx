import ProjectMarkdown from "@/features/work/ProjectMarkdown";

export default function DocumentPreview({ title, content }: { title: string; content: string }) {
  return (
    <article className="border border-border bg-background px-6 py-8 sm:px-10">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {content.trim() ? (
        <div className="project-prose mt-5"><ProjectMarkdown content={content} /></div>
      ) : <p className="mt-4 text-sm text-muted">본문이 비어 있습니다.</p>}
    </article>
  );
}
