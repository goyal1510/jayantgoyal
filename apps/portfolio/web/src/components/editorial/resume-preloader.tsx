"use client";

import { useEffect } from "react";

import { getResumePdf } from "@/lib/portfolio/resume-pdf";

export function ResumePreloader() {
  useEffect(() => {
    const warmResume = () => {
      void getResumePdf().catch(() => undefined);
    };

    if ("requestIdleCallback" in globalThis) {
      const idleHandle = globalThis.requestIdleCallback(warmResume);
      return () => globalThis.cancelIdleCallback(idleHandle);
    }

    const timer = globalThis.setTimeout(warmResume, 300);
    return () => globalThis.clearTimeout(timer);
  }, []);

  return null;
}
