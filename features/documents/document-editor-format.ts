import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import TurndownService from "turndown";

const markdownProcessor = unified()
  .use(remarkParse)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeRaw)
  .use(rehypeSanitize)
  .use(rehypeStringify);

export function markdownToEditorHtml(markdown: string) {
  return String(markdownProcessor.processSync(markdown));
}

function restoreTableMarkup(table: HTMLTableElement) {
  const rows = Array.from(table.rows);
  const first = rows[0];
  const hasMarkedHeader = rows.some(row => row.dataset.documentTableSection === "thead");
  const implicitHeader = first && !hasMarkedHeader && first.cells.length > 0 &&
    Array.from(first.cells).every(cell => cell.tagName === "TH" && cell.scope !== "row");

  for (const row of rows) {
    // Tiptap emits one tbody. Recover the sections used by the A4 stylesheet
    // to format column headers and repeat them if a table spans pages.
    const section = row.dataset.documentTableSection;
    if (section === "thead" || (implicitHeader && row === first)) table.createTHead().append(row);
    if (section === "tfoot") table.createTFoot().append(row);
    delete row.dataset.documentTableSection;

    for (const cell of row.cells) {
      // Tiptap renders alignment as inline CSS, while the Markdown sanitizer
      // accepts the equivalent table attribute and removes inline styles.
      const alignment = cell.style.textAlign;
      if (["left", "center", "right", "justify"].includes(alignment)) cell.setAttribute("align", alignment);
    }
  }
}

export function editorHtmlToMarkdown(html: string) {
  const body = new DOMParser().parseFromString(html, "text/html").body;
  // The sanitizer prefixes IDs when displaying HTML. Store the original IDs so
  // the print stylesheet continues to recognize the résumé sections.
  for (const element of body.querySelectorAll("[id]")) {
    element.id = element.id.replace(/^user-content-/, "");
  }

  for (const table of body.querySelectorAll("table")) restoreTableMarkup(table);

  const converter = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced", bulletListMarker: "-" });
  converter.addRule("keepDocumentStructure", {
    filter: node => {
      if (["TABLE", "DETAILS", "U", "S"].includes(node.nodeName)) return true;
      return ["id", "lang", "align", "width", "height", "title"].some(attribute => node.hasAttribute(attribute));
    },
    replacement: (_text, node) => {
      const html = (node as HTMLElement).outerHTML;
      return (node as HTMLElement).matches("a, img, s, u")
        ? html
        // Raw Markdown HTML blocks can't contain blank lines. The editor emits
        // a fragment without them, but paste and code blocks can introduce them.
        : "\n\n" + html.replace(/\r?\n(?=[\t ]*\r?\n)/g, "&#10;") + "\n\n";
    },
  });
  return converter.turndown(body);
}
