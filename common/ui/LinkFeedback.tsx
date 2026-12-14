"use client";

import { useLinkStatus } from "next/link";
import type { ReactNode } from "react";
import { Spinner } from "./Feedback";

export default function LinkFeedback({ children }: { children?: ReactNode }) {
  const { pending } = useLinkStatus();
  return (
    <span role="status" className="ml-1 inline-flex size-4 shrink-0 items-center justify-center align-middle">
      {pending ? <><Spinner /><span className="sr-only">불러오는 중…</span></> : <span aria-hidden="true">{children}</span>}
    </span>
  );
}
