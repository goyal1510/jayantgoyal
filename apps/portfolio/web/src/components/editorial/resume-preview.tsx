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

import { getResumePdf } from "@/lib/portfolio/resume-pdf";

const ResumeDocument = dynamic(() => import("./resume-document"), {
  ssr: false,
  loading: () => <p role="status">Loading résumé…</p>,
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
export function ResumePreview({ title }: { title: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pdfFile, setPdfFile] = useState<Uint8Array | null>(null);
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

  useEffect(() => {
    if (!visible || pdfFile || failed) return;
    let active = true;
    void getResumePdf()
      .then((file) => {
        if (active) setPdfFile(file);
      })
      .catch(() => {
        if (active) hidePreview();
      });
    return () => {
      active = false;
    };
  }, [failed, hidePreview, pdfFile, visible]);

  if (failed) return null;

  return (
    <PreviewBoundary>
      <section
        ref={containerRef}
        className="shell resume-preview"
        aria-label={title}
      >
        {!visible ? null : pdfFile ? (
          <ResumeDocument file={pdfFile} onUnavailable={hidePreview} />
        ) : (
          <div className="resume-preview__placeholder" role="status" aria-live="polite">
            <div className="resume-preview__placeholder-line resume-preview__placeholder-line--title" />
            <div className="resume-preview__placeholder-line resume-preview__placeholder-line--heading" />
            <div className="resume-preview__placeholder-line resume-preview__placeholder-line--body" />
            <div className="resume-preview__placeholder-line resume-preview__placeholder-line--body" />
            <div className="resume-preview__placeholder-line resume-preview__placeholder-line--body resume-preview__placeholder-line--short" />
          </div>
        )}
      </section>
    </PreviewBoundary>
  );
}
