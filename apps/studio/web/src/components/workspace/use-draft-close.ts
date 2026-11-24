"use client";

import { useEffect, useRef, useState } from "react";

/** Guards sheet dismissal and browser exit; pending writes keep the editor mounted. */
export function useDraftClose(
  dirty: boolean,
  busy: boolean,
  onClose: () => void,
) {
  const afterDiscard = useRef(onClose);
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return {
    confirming,
    cancel: () => setConfirming(false),
    requestClose: (action = onClose) => {
      if (busy) return;
      afterDiscard.current = action;
      if (dirty) setConfirming(true);
      else action();
    },
    discard: async () => {
      if (busy) return false;
      afterDiscard.current();
      return true;
    },
  };
}
