"use client";

import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { ResumeReadingView } from "./resume-reading-view";

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

const assetBase = `/pdfjs/${pdfjs.version}/`;
pdfjs.GlobalWorkerOptions.workerSrc = `${assetBase}pdf.worker.min.mjs`;
const documentOptions = {
  cMapUrl: `${assetBase}cmaps/`,
  cMapPacked: true,
  standardFontDataUrl: `${assetBase}standard_fonts/`,
  wasmUrl: `${assetBase}wasm/`,
  isEvalSupported: false,
};

/** Render selectable PDF pages at the available width, with bounded zoom and pixel density. */
export default function ResumePdfViewer({
  src,
  title,
  onUnavailable,
}: {
  src: string;
  title: string;
  onUnavailable: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [scale, setZoom] = useState(1);
  const readingMode = width < 760;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.floor(entry.contentRect.width));
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} role="region" aria-label={title}>
      {pageCount > 0 && !readingMode && (
        <div className="resume-preview__toolbar" aria-label="PDF controls">
          <span>
            {pageCount} {pageCount === 1 ? "page" : "pages"}
          </span>
          <div className="resume-preview__zoom">
            <button
              type="button"
              aria-label="Zoom out"
              disabled={scale <= 1}
              onClick={() => setZoom(Math.max(1, scale - 0.25))}
            >
              −
            </button>
            <output aria-live="polite">{Math.round(scale * 100)}%</output>
            <button
              type="button"
              aria-label="Zoom in"
              disabled={scale >= 3}
              onClick={() => setZoom(Math.min(3, scale + 0.25))}
            >
              +
            </button>
            <button type="button" onClick={() => setZoom(1)}>
              Fit width
            </button>
          </div>
        </div>
      )}
      {width > 0 ? (
        <Document
          file={src}
          options={documentOptions}
          suspense={false}
          loading={<p role="status">Loading PDF preview…</p>}
          error={null}
          onLoadSuccess={({ numPages }) => setPageCount(numPages)}
          onLoadError={onUnavailable}
          onSourceError={onUnavailable}
          externalLinkTarget="_blank"
        >
          {readingMode ? (
            <ResumeReadingView onUnavailable={onUnavailable} />
          ) : (
            <div
              className="resume-preview__pages"
              tabIndex={0}
              role="region"
              aria-label="PDF pages; scroll horizontally when zoomed"
            >
              <div className="resume-preview__canvas-pages">
                {Array.from({ length: pageCount }, (_, index) => (
                  <Page
                    key={index + 1}
                    pageNumber={index + 1}
                    width={width}
                    scale={scale}
                    devicePixelRatio={Math.min(window.devicePixelRatio || 1, 2)}
                    loading={<p role="status">Loading page {index + 1}…</p>}
                    error={null}
                    onLoadError={onUnavailable}
                    onRenderError={onUnavailable}
                  />
                ))}
              </div>
            </div>
          )}
        </Document>
      ) : (
        <p role="status">Preparing PDF preview…</p>
      )}
    </div>
  );
}
