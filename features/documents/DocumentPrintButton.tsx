"use client";

import { useState } from "react";
import { primaryContentButton } from "@/features/admin/ContentNavigation";

export default function DocumentPrintButton() {
  const [preparing, setPreparing] = useState(false);

  async function print() {
    setPreparing(true);
    const images = document.querySelectorAll<HTMLImageElement>(".document-paper img");
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        Promise.allSettled([document.fonts.ready, ...Array.from(images, image => image.decode())]),
        new Promise<void>(resolve => { timeout = setTimeout(resolve, 5000); }),
      ]);
      window.print();
    } finally {
      clearTimeout(timeout);
      setPreparing(false);
    }
  }

  return (
    <button type="button" disabled={preparing} onClick={print} className={primaryContentButton}>
      {preparing ? "인쇄 준비 중…" : "인쇄 / PDF로 저장"}
    </button>
  );
}
