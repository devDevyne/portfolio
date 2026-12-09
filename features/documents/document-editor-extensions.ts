import { Extension, Node, mergeAttributes } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";

const Details = Node.create({
  name: "documentDetails",
  group: "block",
  content: "documentSummary? block*",
  defining: true,
  parseHTML: () => [{ tag: "details" }],
  renderHTML: ({ HTMLAttributes }) => ["details", mergeAttributes(HTMLAttributes, { open: "" }), 0],
});

const Summary = Node.create({
  name: "documentSummary",
  content: "inline*",
  defining: true,
  parseHTML: () => [{ tag: "summary" }],
  renderHTML: () => ["summary", 0],
});

// These attributes carry the résumé's print anchors, photo-cell alignment,
// and table semantics through edits. TableKit handles rowSpan and colSpan.
const DocumentAttributes = Extension.create({
  name: "documentAttributes",
  addGlobalAttributes() {
    const preserve = (attrs: string[]) => Object.fromEntries(attrs.map(attribute => [attribute, {
      default: null,
      parseHTML: (element: HTMLElement) => element.getAttribute(attribute),
      renderHTML: (values: Record<string, string | null>) =>
        values[attribute] ? { [attribute]: values[attribute] } : {},
    }]));

    return [
      { types: ["paragraph", "heading", "table", "documentDetails"], attributes: preserve(["id", "lang", "align"]) },
      { types: ["tableCell", "tableHeader"], attributes: preserve(["id", "scope", "headers"]) },
      {
        types: ["tableRow"],
        attributes: {
          tableSection: {
            default: null,
            parseHTML: (element: HTMLElement) => {
              const parent = element.parentElement?.localName;
              return parent === "thead" || parent === "tfoot" ? parent : null;
            },
            renderHTML: ({ tableSection }: { tableSection?: string }) =>
              tableSection ? { "data-document-table-section": tableSection } : {},
          },
        },
      },
    ];
  },
});

export const documentEditorExtensions = [
  StarterKit.configure({ link: { openOnClick: false, defaultProtocol: "https" } }),
  TableKit,
  Image.configure({ allowBase64: false }),
  Details,
  Summary,
  DocumentAttributes,
];
