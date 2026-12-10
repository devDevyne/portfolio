import "server-only";
import { createClient } from "@supabase/supabase-js";

export type SiteProfileItem = {
  id: number;
  type: "intro_title" | "intro" | "strength" | "email" | "link";
  label: string | null;
  content: string;
  use_yn: "Y" | "N";
  disp_yn: "Y" | "N";
  sort_order: number;
};

const previousIntroLead = "Java/Spring 백엔드와 React 프론트엔드 개발 경험 3년 3개월을 바탕으로 AI 엔지니어로 전환하고 있습니다. 환경 데이터 수집·집계·결측 처리, 결제 후처리 실패 추적·재시도, 알림과 보고 자동화를 구현했습니다.";
const revisedIntroLead = "Java/Spring으로 환경 데이터 수집·집계와 결측 처리, 결제 후처리 재시도, 보고 자동화를 구현했습니다.";

/** Public profile content only. No admin key or user session is used. */
export async function getSiteProfile(): Promise<SiteProfileItem[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error("Supabase URL과 Publishable key 환경변수가 필요합니다.");
  }
  if (!key.startsWith("sb_publishable_")) {
    throw new Error("프로필 조회에는 Publishable key를 사용해야 합니다.");
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (input, init) => fetch(input, {
        ...init,
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      }),
    },
  });

  // RLS enforces use_yn = 'Y' AND disp_yn = 'Y'; no duplicate filter here.
  const { data, error } = await supabase
    .from("site_profile")
    .select("id, type, label, content, use_yn, disp_yn, sort_order")
    .order("sort_order", { ascending: true })
    .order("id", { ascending: true })
    .returns<SiteProfileItem[]>();

  if (error) {
    // Do not turn connection/permission errors into a successful empty list.
    throw new Error(`프로필 정보를 조회하지 못했습니다 (${error.code || "network_error"}).`);
  }

  return (data ?? []).map((item) => {
    // Apply the copy edit only to the previous opening paragraph so newer edits take precedence.
    if (item.type !== "intro" || item.content.split(/\r?\n\r?\n/, 1)[0] !== previousIntroLead) return item;
    return { ...item, content: revisedIntroLead + item.content.slice(previousIntroLead.length) };
  });
}
