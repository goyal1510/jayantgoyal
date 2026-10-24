"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const ResumePdfViewer = dynamic(() => import("./resume-pdf-viewer"), {
  ssr: false,
  loading: () => <p role="status">Loading PDF preview…</p>,
});

/** Defer the PDF renderer and download until the preview approaches the viewport. */
export function ResumePreview({ src, title }: { src: string; title: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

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

  return (
    <div ref={containerRef} className="resume-preview">
      {visible && <ResumePdfViewer src={src} title={title} />}
      <p className="resume-preview__fallback">
        <a href={src} target="_blank" rel="noopener noreferrer">
          Open PDF in a new tab
        </a>
      </p>
      <noscript>Enable JavaScript for the inline PDF preview.</noscript>
    </div>
  );
}
