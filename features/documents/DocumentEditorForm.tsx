"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import { useActionState, useMemo, useState, useTransition } from "react";
import { importDocumentContent } from "@/app/admin/documents/actions";
import { contentButton, primaryContentButton } from "@/features/admin/ContentNavigation";
import DocumentEditorToolbar from "./DocumentEditorToolbar";
import { fieldControl } from "./DocumentForms";
import { documentEditorExtensions } from "./document-editor-extensions";
import { editorHtmlToMarkdown, markdownToEditorHtml } from "./document-editor-format";
import { documentKinds, type ApplicationDocument, type ContentSource, type DocumentKind } from "./document-model";
import "./document-editor.css";

type Action = (previous: string | null, form: FormData) => Promise<string | null>;

export default function DocumentEditorForm({ document, kind, sources, save, saved }: {
  document?: ApplicationDocument;
  kind: DocumentKind;
  sources: ContentSource[];
  save: Action;
  saved: string | null;
}) {
  const initialBody = document?.body_markdown ?? documentKinds[kind].initial;
  const initialHtml = useMemo(() => markdownToEditorHtml(initialBody), [initialBody]);
  const [title, setTitle] = useState(document?.title ?? documentKinds[kind].label);
  const [bodyChanged, setBodyChanged] = useState(false);
  const [keys, setKeys] = useState<string[]>([]);
  const [importError, setImportError] = useState("");
  const [isImporting, startImport] = useTransition();

  const editor = useEditor({
    extensions: documentEditorExtensions,
    content: initialHtml,
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    onUpdate: () => setBodyChanged(true),
    editorProps: {
      attributes: {
        class: "project-prose document-editor-content",
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": "document-body-label",
      },
    },
  }, [initialHtml]);

  const [error, action, pending] = useActionState(async (previous: string | null, form: FormData) => {
    if (!editor) return "편집기가 준비되면 다시 저장해 주세요.";
    try {
      if (bodyChanged) form.set("body_markdown", editorHtmlToMarkdown(editor.getHTML()));
      else if (!document) form.set("body_markdown", initialBody);
    } catch {
      return "본문을 저장할 수 없습니다. 편집 내용을 확인한 뒤 다시 시도해 주세요.";
    }
    return save(previous, form);
  }, null);

  function importContent() {
    if (!editor) return;
    setImportError("");
    startImport(async () => {
      try {
        const content = await importDocumentContent(keys);
        if (content === null || !editor.commands.insertContentAt(editor.state.doc.content.size, markdownToEditorHtml(content))) {
          setImportError("선택한 내용을 가져오지 못했습니다. 항목을 다시 확인해 주세요.");
          return;
        }
        setKeys([]);
      } catch {
        setImportError("선택한 내용을 가져오지 못했습니다. 다시 시도해 주세요.");
      }
    });
  }

  const changed = bodyChanged || title !== (document?.title ?? documentKinds[kind].label);

  return (
    <form action={action} className="space-y-5" aria-busy={pending}>
      <input type="hidden" name="kind" value={kind} />
      <label className="block text-sm font-medium">문서 제목
        <input name="title" required maxLength={150} className={fieldControl} value={title}
          onChange={event => setTitle(event.target.value)} />
      </label>
      {sources.length > 0 && (
        <details className="border-y border-border py-3">
          <summary className="cursor-pointer py-2 text-sm font-medium text-accent">경력 및 프로젝트 가져오기</summary>
          <div className="grid gap-2 py-3 sm:grid-cols-2">
            {sources.map(({ key, label }) => (
              <label key={key} className="flex min-h-8 items-center gap-2 text-sm">
                <input type="checkbox" checked={keys.includes(key)} className="size-4 accent-accent"
                  onChange={event => setKeys(current => event.target.checked ? [...current, key] : current.filter(item => item !== key))} />
                {label}
              </label>
            ))}
          </div>
          <p className="mb-3 text-xs text-muted">선택한 항목의 내용이 문서 하단에 추가됩니다.</p>
          <button type="button" disabled={!editor || !keys.length || isImporting || pending} onClick={importContent}
            className={contentButton + " disabled:opacity-50"}>{isImporting ? "가져오는 중…" : "선택 항목 추가"}</button>
          {importError && <p role="alert" className="mt-3 text-sm text-red-700">{importError}</p>}
        </details>
      )}
      <div>
        <p id="document-body-label" className="block text-sm font-medium">본문</p>
        <div className="mt-2 overflow-hidden rounded-sm border border-border bg-background">
          {editor ? <><DocumentEditorToolbar editor={editor} /><EditorContent editor={editor} /></>
            : <p role="status" className="min-h-36 px-4 py-3 text-sm text-muted">편집기를 불러오는 중…</p>}
        </div>
      </div>
      {saved && !changed && !error && <p role="status" className="text-sm text-accent">{saved}</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button disabled={!editor || pending || isImporting} className={primaryContentButton}>{pending ? "저장 중…" : "문서 저장"}</button>
    </form>
  );
}
