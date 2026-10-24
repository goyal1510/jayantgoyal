"use client";

import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";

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
}: {
  src: string;
  title: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [failed, setFailed] = useState(false);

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
      {pageCount > 0 && !failed && (
        <div className="resume-preview__toolbar" aria-label="PDF controls">
          <span>
            {pageCount} {pageCount === 1 ? "page" : "pages"}
          </span>
          <div className="resume-preview__zoom">
            <button
              type="button"
              aria-label="Zoom out"
              disabled={zoom <= 1}
              onClick={() => setZoom((value) => Math.max(1, value - 0.25))}
            >
              −
            </button>
            <output aria-live="polite">{Math.round(zoom * 100)}%</output>
            <button
              type="button"
              aria-label="Zoom in"
              disabled={zoom >= 2}
              onClick={() => setZoom((value) => Math.min(2, value + 0.25))}
            >
              +
            </button>
            <button type="button" onClick={() => setZoom(1)}>
              Fit width
            </button>
          </div>
        </div>
      )}
      {failed ? (
        <p role="alert">
          The preview could not be loaded. Open the PDF below or download a
          copy.
        </p>
      ) : width > 0 ? (
        <div
          className="resume-preview__pages"
          tabIndex={0}
          role="region"
          aria-label="PDF pages; scroll horizontally when zoomed"
        >
          <Document
            file={src}
            options={documentOptions}
            suspense={false}
            loading={<p role="status">Loading PDF preview…</p>}
            error={<p role="alert">The preview could not be loaded.</p>}
            onLoadSuccess={({ numPages }) => setPageCount(numPages)}
            onLoadError={() => setFailed(true)}
            onSourceError={() => setFailed(true)}
            externalLinkTarget="_blank"
          >
            {Array.from({ length: pageCount }, (_, index) => (
              <Page
                key={index + 1}
                pageNumber={index + 1}
                width={width}
                scale={zoom}
                devicePixelRatio={Math.min(window.devicePixelRatio || 1, 2)}
                loading={<p role="status">Loading page {index + 1}…</p>}
                onLoadError={() => setFailed(true)}
                onRenderError={() => setFailed(true)}
              />
            ))}
          </Document>
        </div>
      ) : (
        <p role="status">Preparing PDF preview…</p>
      )}
    </div>
  );
}
