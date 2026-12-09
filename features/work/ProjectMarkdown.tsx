import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";

export default function ProjectMarkdown({ content, expandDetails = false }: { content: string; expandDetails?: boolean }) {
  return (
    <ReactMarkdown
      rehypePlugins={[rehypeRaw, rehypeSanitize]}
      components={{
        h1: () => null,
        ...(expandDetails && {
          details: ({ children, id, title }) => <section id={id} title={title} className="document-detail">{children}</section>,
          summary: ({ children }) => <p className="document-detail-title">{children}</p>,
        }),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
