export function Spinner() {
  return <span aria-hidden="true" className="inline-block size-4 shrink-0 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />;
}

export function PageLoading() {
  return (
    <div role="status" className="flex min-h-40 items-center justify-center gap-3 text-sm text-accent">
      <Spinner />
      불러오는 중…
    </div>
  );
}

export function ResultNotice({ children, error = false }: { children: string | null; error?: boolean }) {
  if (!children) return null;

  return (
    <p role={error ? "alert" : "status"} className={error
      ? "rounded-sm border border-red-700/30 bg-red-700/5 px-3 py-2 text-sm text-red-700"
      : "rounded-sm border border-accent/30 bg-accent/5 px-3 py-2 text-sm text-accent"}>
      {children}
    </p>
  );
}
