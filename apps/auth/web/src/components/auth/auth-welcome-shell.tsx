import { applicationUrl } from "@jayantgoyal/web-urls";
import { ApplicationFooter } from "@jayantgoyal/web-ui/application-footer";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { PERSON_BRAND } from "@jayantgoyal/web-brand";
import { ThemeMenu } from "@jayantgoyal/web-ui/theme-menu";

export function AuthWelcomeShell({ children }: { children: ReactNode }) {
  return (
    <main className="flex h-svh flex-col overflow-hidden bg-[#0f1012] text-[#f5f1e9]">
      <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1.12fr)_minmax(420px,0.88fr)]">
        <section className="relative isolate hidden overflow-hidden bg-[#111214] lg:block">
          <Image
            src="/assets/auth-welcome-art.png"
            alt=""
            fill
            loading="lazy"
            sizes="(min-width: 1024px) 58vw, 0px"
            className="absolute inset-0 size-full object-cover object-[68%_50%] opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0d0e10]/80 via-[#0d0e10]/10 to-[#0d0e10]/95" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0d0e10]/70 via-transparent to-transparent" />

          <div className="relative z-10 flex min-h-[430px] flex-col p-6 sm:min-h-[500px] sm:p-9 lg:min-h-full lg:p-12">
            <header className="flex items-center justify-between gap-4">
              <Link
                href={PERSON_BRAND.canonicalUrl}
                className="group inline-flex items-center gap-2 font-serif text-xl tracking-[-0.03em]"
              >
                {PERSON_BRAND.name}
                <ArrowUpRight className="size-3.5 opacity-60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
              <span className="size-8" aria-hidden="true" />
            </header>
          </div>
        </section>

        <section className="application-surface flex flex-col bg-[#f4efe6] text-[#1a1a1c] dark:bg-[#191a1d] dark:text-[#f5f1e9] lg:min-h-[620px]">
          <header className="flex items-center justify-end gap-2 px-6 py-6 sm:px-10 sm:py-8 lg:px-12">
            <Link
              href={PERSON_BRAND.canonicalUrl}
              className="mr-auto font-serif text-xl lg:hidden"
            >
              {PERSON_BRAND.name}
            </Link>
            <ThemeMenu />
            <a
              className="inline-flex min-h-10 items-center rounded-md px-3 text-sm underline-offset-4 hover:underline focus-visible:outline-2"
              href={applicationUrl(
                "studio",
                "/",
                process.env.NEXT_PUBLIC_STUDIO_URL,
              )}
            >
              Back to Studio
            </a>
          </header>

          <div className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10 lg:px-12">
            <div className="w-full max-w-[390px]">{children}</div>
          </div>
        </section>
      </div>
      <ApplicationFooter className="auth-entry-footer" />
    </main>
  );
}
