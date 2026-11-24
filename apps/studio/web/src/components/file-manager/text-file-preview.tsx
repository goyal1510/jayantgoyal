"use client";

import { useEffect, useState } from "react";

const PREVIEW_LIMIT = 2 * 1024 * 1024;

/** Read at most 2 MiB and render escaped text, including uploaded HTML and scripts. */
export function TextFilePreview({ url }: { url: string }) {
  const [preview, setPreview] = useState<{ text?: string; error?: string }>({});
  useEffect(() => {
    const controller = new AbortController();
    setPreview({});
    void (async () => {
      let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok || !response.body)
          throw new Error("Unable to read this file.");
        reader = response.body.getReader();
        const chunks: Uint8Array[] = [];
        let length = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          length += value.byteLength;
          if (length > PREVIEW_LIMIT)
            throw new Error(
              "This file is too large to preview. Download it to read the content.",
            );
          chunks.push(value);
        }
        const bytes = new Uint8Array(length);
        let offset = 0;
        for (const chunk of chunks) {
          bytes.set(chunk, offset);
          offset += chunk.byteLength;
        }
        if (!controller.signal.aborted)
          setPreview({ text: new TextDecoder().decode(bytes) });
      } catch (error) {
        if (!controller.signal.aborted)
          setPreview({
            error:
              error instanceof Error
                ? error.message
                : "Unable to read this file.",
          });
      } finally {
        await reader?.cancel().catch(() => {});
      }
    })();
    return () => controller.abort();
  }, [url]);
  return (
    <div className="h-[60vh] overflow-auto rounded-lg border bg-background p-4 sm:h-[80vh]">
      {preview.error ? (
        <p role="alert" className="text-sm text-muted-foreground">
          {preview.error}
        </p>
      ) : preview.text === undefined ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading preview…
        </p>
      ) : (
        <pre className="whitespace-pre-wrap break-words font-mono text-sm">
          {preview.text}
        </pre>
      )}
    </div>
  );
}
