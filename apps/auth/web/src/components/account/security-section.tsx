"use client";

import { useRef, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronRight, KeyRound, LockKeyhole, ShieldCheck } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@jayantgoyal/web-ui/sheet";

export function SecuritySection({
  section,
  title,
  status,
  action,
  onClose,
  children,
}: {
  section: "password" | "mfa" | "providers";
  title: string;
  status?: string;
  action: string;
  onClose?: () => void;
  children: ReactNode;
}) {
  const details = {
    password: {
      icon: LockKeyhole,
      description: "Update your password after verifying your identity.",
    },
    mfa: {
      icon: ShieldCheck,
      description: "Require an authenticator code when you sign in.",
    },
    providers: {
      icon: KeyRound,
      description: "Manage your connected sign-in providers.",
    },
  }[section];
  const Icon = details.icon;
  const searchParams = useSearchParams();
  const heading = useRef<HTMLHeadingElement>(null);
  const open = searchParams.get("section") === section;

  function changeOpen(next: boolean) {
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("section", section);
    else if (url.searchParams.get("section") === section) {
      url.searchParams.delete("section");
      onClose?.();
    } else return;
    window.history.replaceState(null, "", url);
  }

  return (
    <Sheet open={open} onOpenChange={changeOpen}>
      <div className="flex items-start gap-4 px-4 py-5 sm:px-5">
        <Icon aria-hidden="true" className="mt-1 size-5 shrink-0" />
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="min-w-0 flex-1 basis-48">
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {details.description}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {status && (
              <span className="text-sm text-muted-foreground">{status}</span>
            )}
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="min-h-10 rounded-lg"
                aria-label={`${action} ${title.toLowerCase()}`}
              >
                {action}
                <ChevronRight aria-hidden="true" />
              </Button>
            </SheetTrigger>
          </div>
        </div>
      </div>
      <SheetContent
        aria-describedby={undefined}
        className="application-surface w-full gap-0 text-foreground sm:max-w-md motion-reduce:animate-none"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          heading.current?.focus({ preventScroll: true });
        }}
      >
        <SheetHeader className="h-(--application-header-height) shrink-0 justify-center border-b border-border px-5 py-0 pr-12">
          <SheetTitle
            ref={heading}
            tabIndex={-1}
            className="text-base outline-none"
          >
            {title}
          </SheetTitle>
        </SheetHeader>
        <div className="p-5">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
