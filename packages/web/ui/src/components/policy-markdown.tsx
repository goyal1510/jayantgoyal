import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
/** Policy Markdown is rendered without raw HTML or executable embedded content. */
export function PolicyMarkdown({ content }: { content: string }) {
  return <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>;
}
