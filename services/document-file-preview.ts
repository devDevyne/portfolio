import mammoth from "mammoth";
import { PDFDocument } from "pdf-lib";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import { unified } from "unified";

const docxPreview = unified()
  .use(rehypeRaw)
  .use(rehypeSanitize, {
    tagNames: [
      "a", "blockquote", "br", "em", "h1", "h2", "h3", "h4", "h5", "h6",
      "li", "ol", "p", "s", "strong", "sub", "sup", "table", "tbody", "td", "th", "thead", "tr", "u", "ul",
    ],
    attributes: { ol: ["start"], td: ["colSpan", "rowSpan"], th: ["colSpan", "rowSpan"] },
    strip: ["script", "style", "iframe", "img"],
  })
  .use(rehypeStringify);

export async function renderDocxPreview(bytes: ArrayBuffer) {
  const { value } = await mammoth.convertToHtml({ buffer: Buffer.from(bytes) }, {
    externalFileAccess: false,
    includeEmbeddedStyleMap: false,
    convertImage: mammoth.images.imgElement(async () => ({ src: "" })),
  });

  const tree = await docxPreview.run({ type: "root", children: [{ type: "raw", value }] });
  const html = docxPreview.stringify(tree);
  if (!html.trim()) throw new Error("Empty DOCX preview");
  return html;
}

export async function validatePdfPreview(bytes: ArrayBuffer) {
  const document = await PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: true });
  if (!document.getPageCount()) throw new Error("Empty PDF preview");
}
