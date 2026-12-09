"use client";

import { useState, type MouseEvent } from "react";
import { useEditorState, type Editor } from "@tiptap/react";

type Tool = {
  label: string;
  run: () => boolean | void;
  pressed?: boolean;
  disabled?: boolean;
};

function ToolButton({ label, run, pressed, disabled }: Tool) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={pressed}
      onMouseDown={(event: MouseEvent) => event.preventDefault()}
      onClick={run}
      className="min-h-9 rounded-sm border border-transparent px-2.5 text-sm font-medium text-foreground hover:border-border aria-pressed:bg-accent/10 aria-pressed:text-accent disabled:opacity-45"
    >
      {label}
    </button>
  );
}

export default function DocumentEditorToolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      heading: current.isActive("heading", { level: 2 }),
      subheading: current.isActive("heading", { level: 3 }),
      bold: current.isActive("bold"),
      italic: current.isActive("italic"),
      bullet: current.isActive("bulletList"),
      ordered: current.isActive("orderedList"),
      inTable: current.isActive("table"),
      canMerge: current.can().mergeCells(),
      canSplit: current.can().splitCell(),
      canUndo: current.can().undo(),
      canRedo: current.can().redo(),
    }),
  });
  const [urlMode, setUrlMode] = useState<"link" | "image" | null>(null);
  const [url, setUrl] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [error, setError] = useState("");

  const formatTools: Tool[] = [
    { label: "제목", run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), pressed: state.heading },
    { label: "소제목", run: () => editor.chain().focus().toggleHeading({ level: 3 }).run(), pressed: state.subheading },
    { label: "굵게", run: () => editor.chain().focus().toggleBold().run(), pressed: state.bold },
    { label: "기울임", run: () => editor.chain().focus().toggleItalic().run(), pressed: state.italic },
    { label: "글머리표", run: () => editor.chain().focus().toggleBulletList().run(), pressed: state.bullet },
    { label: "번호 목록", run: () => editor.chain().focus().toggleOrderedList().run(), pressed: state.ordered },
  ];

  const tableTools: Tool[] = [
    { label: "행 추가", run: () => editor.chain().focus().addRowAfter().run() },
    { label: "열 추가", run: () => editor.chain().focus().addColumnAfter().run() },
    { label: "행 삭제", run: () => editor.chain().focus().deleteRow().run() },
    { label: "열 삭제", run: () => editor.chain().focus().deleteColumn().run() },
    { label: "셀 병합", run: () => editor.chain().focus().mergeCells().run(), disabled: !state.canMerge },
    { label: "셀 분할", run: () => editor.chain().focus().splitCell().run(), disabled: !state.canSplit },
  ];

  function editUrl(mode: "link" | "image") {
    setError("");
    setUrl(mode === "link" ? editor.getAttributes("link").href ?? "" : "");
    setImageAlt("");
    setUrlMode(mode);
  }

  function applyUrl() {
    const value = url.trim();
    const parsed = URL.canParse(value) ? new URL(value) : null;
    if (!parsed || (parsed.protocol !== "https:" && parsed.protocol !== "http:" &&
      !(urlMode === "link" && parsed.protocol === "mailto:"))) {
      setError("유효한 주소를 입력해 주세요.");
      return;
    }
    if (urlMode === "image") {
      editor.chain().focus().setImage({ src: value, alt: imageAlt.trim() }).run();
    } else if (editor.state.selection.empty && !editor.isActive("link")) {
      editor.chain().focus().insertContent({
        type: "text",
        text: value,
        marks: [{ type: "link", attrs: { href: value } }],
      }).run();
    } else {
      editor.chain().focus().extendMarkRange("link").setLink({ href: value }).run();
    }
    setUrlMode(null);
  }

  return (
    <div className="space-y-2 border-b border-border bg-background px-2 py-1.5">
      <div role="group" aria-label="문서 서식" className="flex flex-wrap items-center gap-0.5">
        {formatTools.map(tool => <ToolButton key={tool.label} {...tool} />)}
        <ToolButton label="링크" run={() => editUrl("link")} pressed={urlMode === "link"} />
        <ToolButton label="이미지" run={() => editUrl("image")} pressed={urlMode === "image"} />
        <ToolButton label="표 추가" run={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} />
        <ToolButton label="실행 취소" run={() => editor.chain().focus().undo().run()} disabled={!state.canUndo} />
        <ToolButton label="다시 실행" run={() => editor.chain().focus().redo().run()} disabled={!state.canRedo} />
      </div>
      {state.inTable && (
        <div role="group" aria-label="표 편집" className="flex flex-wrap items-center gap-0.5 border-t border-border pt-1">
          {tableTools.map(tool => <ToolButton key={tool.label} {...tool} />)}
        </div>
      )}
      {urlMode && (
        <div className="flex flex-wrap items-end gap-2 px-2 pb-2">
          <label className="min-w-48 flex-1 text-sm">
            {urlMode === "link" ? "링크 주소" : "이미지 주소"}
            <input value={url} onChange={event => setUrl(event.target.value)} inputMode="url"
              onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); applyUrl(); } }}
              className="mt-1 block w-full rounded-sm border border-border px-2 py-1.5" />
          </label>
          {urlMode === "image" && (
            <label className="min-w-32 flex-1 text-sm">
              이미지 설명
              <input value={imageAlt} onChange={event => setImageAlt(event.target.value)}
                className="mt-1 block w-full rounded-sm border border-border px-2 py-1.5" />
            </label>
          )}
          <ToolButton label="적용" run={applyUrl} />
          {urlMode === "link" && <ToolButton label="링크 제거" run={() => {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
            setUrlMode(null);
          }} />}
          <ToolButton label="닫기" run={() => setUrlMode(null)} />
          {error && <p role="alert" className="w-full text-sm text-red-700">{error}</p>}
        </div>
      )}
    </div>
  );
}
