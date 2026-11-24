"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/** Protect unsaved article edits on Cancel, internal links and browser unload. */
export function useBlogNavigation(dirty: boolean, saving: boolean) {
  const router = useRouter();
  const [destination, setDestination] = useState<string | null>(null);
  const leave = (href: string) => {
    if (saving) return;
    if (dirty) setDestination(href);
    else router.push(href);
  };
  useEffect(() => {
    if (!dirty && !saving) return;
    const unload = (event: BeforeUnloadEvent) => event.preventDefault();
    const click = (event: MouseEvent) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)
      )
        return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (
        !link ||
        link.hasAttribute("download") ||
        (link.target && link.target !== "_self")
      )
        return;
      const url = new URL(link.href, window.location.href);
      if (
        url.origin !== window.location.origin ||
        url.pathname === window.location.pathname
      )
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!saving) setDestination(url.pathname + url.search + url.hash);
    };
    window.addEventListener("beforeunload", unload);
    window.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      window.removeEventListener("click", click, true);
    };
  }, [dirty, saving]);
  return {
    destination,
    setDestination,
    leave,
    confirm: () => {
      if (destination && !saving) {
        const href = destination;
        setDestination(null);
        router.push(href);
      }
    },
  };
}
