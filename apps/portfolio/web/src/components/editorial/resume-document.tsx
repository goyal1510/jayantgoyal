"use client";

import { Document, pdfjs } from "react-pdf";

import { ResumeReadingView } from "./resume-reading-view";

const assetBase = `/pdfjs/${pdfjs.version}/`;
pdfjs.GlobalWorkerOptions.workerSrc = `${assetBase}pdf.worker.min.mjs`;
const documentOptions = {
  cMapUrl: `${assetBase}cmaps/`,
  cMapPacked: true,
  standardFontDataUrl: `${assetBase}standard_fonts/`,
  wasmUrl: `${assetBase}wasm/`,
  isEvalSupported: false,
};

/** Load the canonical PDF solely as the source for the responsive reading layout. */
export default function ResumeDocument({
  file,
  onUnavailable,
}: {
  file: Uint8Array;
  onUnavailable: () => void;
}) {
  return (
    <Document
      file={{ data: file }}
      options={documentOptions}
      suspense={false}
      loading={<p role="status">Loading résumé…</p>}
      error={null}
      onLoadError={onUnavailable}
      onSourceError={onUnavailable}
    >
      <ResumeReadingView onUnavailable={onUnavailable} />
    </Document>
  );
}
