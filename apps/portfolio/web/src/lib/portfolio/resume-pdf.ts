let resumePdfRequest: Promise<Uint8Array> | null = null;

/** Share one browser request between background preloading and the résumé view. */
export function getResumePdf(): Promise<Uint8Array> {
  if (!resumePdfRequest) {
    resumePdfRequest = fetch("/api/resume", { cache: "force-cache" })
      .then((response) => {
        if (!response.ok) throw new Error("Resume request failed");
        return response.arrayBuffer();
      })
      .then((buffer) => new Uint8Array(buffer))
      .catch((error: unknown) => {
        resumePdfRequest = null;
        throw error;
      });
  }

  return resumePdfRequest.then((bytes) => bytes.slice());
}