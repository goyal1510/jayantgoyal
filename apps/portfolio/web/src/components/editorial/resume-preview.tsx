"use client";

import dynamic from "next/dynamic";
import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

const ResumePdfViewer = dynamic(() => import("./resume-pdf-viewer"), {
  ssr: false,
  loading: () => <p role="status">Loading PDF preview…</p>,
});

/** Hide the whole preview if the renderer bundle or a render-time browser API fails. */
class PreviewBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Defer the PDF renderer and hide its section when a document or page fails. */
export function ResumePreview({ src, title }: { src: string; title: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);
  const hidePreview = useCallback(() => setFailed(true), []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  if (failed) return null;

  return (
    <PreviewBoundary>
      <section
        ref={containerRef}
        className="shell resume-preview"
        aria-label={title}
      >
        {visible && (
          <ResumePdfViewer
            src={src}
            title={title}
            onUnavailable={hidePreview}
          />
        )}
      </section>
    </PreviewBoundary>
  );
}
