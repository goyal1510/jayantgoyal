"use client";

import { ArrowDownRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import type {
  PortfolioNavigationItem,
  PortfolioSectionContent,
} from "@/lib/portfolio/editorial-data";
import { getResumePdf } from "@/lib/portfolio/resume-pdf";
import { ColorThemeToggle } from "@/components/editorial/color-theme-toggle";
import {
  getPortfolioNavigationHref,
  isPortfolioNavigationItemCurrent,
  type PortfolioNavigationSurface,
} from "@/lib/portfolio/navigation";

function preloadResumePdf() {
  void getResumePdf().catch(() => undefined);
}

function preloadResumeAssets() {
  preloadResumePdf();
  void import("./resume-document").catch(() => undefined);
}

export function PortfolioNavigation({
  surface,
  ariaLabel,
  items,
  contact,
}: {
  surface: PortfolioNavigationSurface;
  ariaLabel: string;
  items: PortfolioNavigationItem[];
  contact?: PortfolioSectionContent;
}) {
  const pathname = usePathname();
  const menuId = useId();
  const menuLabelId = useId();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const navigationItems = items;

  useEffect(() => {
    const startPreload = () => {
      if ("requestIdleCallback" in globalThis) {
        const idleHandle = globalThis.requestIdleCallback(preloadResumePdf);
        return () => globalThis.cancelIdleCallback(idleHandle);
      }

      const timer = globalThis.setTimeout(preloadResumePdf, 300);
      return () => globalThis.clearTimeout(timer);
    };

    return startPreload();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    const focusFrame = window.requestAnimationFrame(() => {
      firstLinkRef.current?.focus();
    });
    const desktopQuery = window.matchMedia("(min-width: 761px)");

    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      window.requestAnimationFrame(() => toggleRef.current?.focus());
    };
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target) &&
        !toggleRef.current?.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };
    const keepFocusInMenu = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;

      const focusable = Array.from(
        menuRef.current?.querySelectorAll<HTMLAnchorElement>("a[href]") ?? [],
      );
      const firstFocusable = focusable[0];
      const lastFocusable = focusable.at(-1);
      if (!firstFocusable || !lastFocusable) return;

      if (event.shiftKey && document.activeElement === firstFocusable) {
        event.preventDefault();
        lastFocusable.focus();
      } else if (!event.shiftKey && document.activeElement === lastFocusable) {
        event.preventDefault();
        firstFocusable.focus();
      }
    };

    document.body.style.overflow = "hidden";
    desktopQuery.addEventListener("change", closeOnDesktop);
    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("keydown", keepFocusInMenu);
    window.addEventListener("pointerdown", closeOnOutsidePointer);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.body.style.overflow = previousOverflow;
      desktopQuery.removeEventListener("change", closeOnDesktop);
      window.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("keydown", keepFocusInMenu);
      window.removeEventListener("pointerdown", closeOnOutsidePointer);
    };
  }, [menuOpen]);

  return (
    <>
      <nav className="portfolio-navigation" aria-label={ariaLabel}>
        <div className="portfolio-navigation__links">
          {navigationItems.map((item) => (
            <Link
              key={item.key}
              href={getPortfolioNavigationHref(item.key, surface)}
              data-nav-key={item.key}
              aria-current={
                isPortfolioNavigationItemCurrent(item.key, pathname)
                  ? "page"
                  : undefined
              }
              onPointerEnter={
                item.key === "resume" ? preloadResumeAssets : undefined
              }
              onFocus={item.key === "resume" ? preloadResumeAssets : undefined}
            >
              {item.label}
            </Link>
          ))}
        </div>
        <ColorThemeToggle />
        <button
          ref={toggleRef}
          type="button"
          className={`portfolio-navigation__toggle${menuOpen ? " is-open" : ""}`}
          aria-expanded={menuOpen}
          aria-controls={menuId}
          aria-label={
            menuOpen ? "Close navigation menu" : "Open navigation menu"
          }
          onClick={() => setMenuOpen((current) => !current)}
        >
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>
      </nav>

      {menuOpen ? (
        <div
          ref={menuRef}
          id={menuId}
          className="portfolio-mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-labelledby={menuLabelId}
        >
          <div className="shell portfolio-mobile-menu__inner">
            <div className="portfolio-mobile-menu__eyebrow">
              <span id={menuLabelId}>Navigation / Portfolio</span>
              <span>
                {String(navigationItems.length).padStart(2, "0")} sections
              </span>
            </div>

            <ol className="portfolio-mobile-menu__list">
              {navigationItems.map((item, index) => {
                const current = isPortfolioNavigationItemCurrent(
                  item.key,
                  pathname,
                );

                return (
                  <li key={item.key}>
                    <Link
                      ref={index === 0 ? firstLinkRef : undefined}
                      href={getPortfolioNavigationHref(item.key, surface)}
                      aria-current={current ? "page" : undefined}
                      onClick={() => setMenuOpen(false)}
                      onPointerEnter={
                        item.key === "resume" ? preloadResumeAssets : undefined
                      }
                      onFocus={
                        item.key === "resume" ? preloadResumeAssets : undefined
                      }
                    >
                      <span className="portfolio-mobile-menu__index">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <strong>{item.label}</strong>
                      <span className="portfolio-mobile-menu__note">
                        {item.note}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>

            <div className="portfolio-mobile-menu__footer">
              <p>
                {contact?.headline || "Have a role or a product to discuss?"}
              </p>
              <Link
                href={surface === "home" ? "#contact" : "/contact"}
                onClick={() => setMenuOpen(false)}
              >
                {contact?.accent || contact?.supportingText || "Get in touch"}{" "}
                <ArrowDownRight aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
