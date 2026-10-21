"use client";

import useEmblaCarousel from "embla-carousel-react";
import AutoScroll from "embla-carousel-auto-scroll";
import { WheelGesturesPlugin } from "embla-carousel-wheel-gestures";
import { Children, useEffect, type ReactNode } from "react";

/** Moves cards along a wheel-like arc; dragging or scrolling takes over from autoplay. */
export function EditorialCarousel({
  children,
  label,
  variant,
}: {
  children: ReactNode;
  label: string;
  variant: "work" | "writing";
}) {
  const [viewportRef, api] = useEmblaCarousel(
    { loop: true, align: "center", dragFree: true },
    [
      AutoScroll({ speed: 0.55, playOnInit: false, stopOnInteraction: true }),
      WheelGesturesPlugin({ forceWheelAxis: "x" }),
    ],
  );

  useEffect(() => {
    if (!api) return;
    const viewport = api.rootNode();
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const autoScroll = api.plugins().autoScroll;
    let visible = false;
    let manual = false;
    let frame = 0;

    // Animate the inner card so Embla retains ownership of its slide transforms.
    const draw = () => {
      const bounds = viewport.getBoundingClientRect();
      const center = bounds.left + bounds.width / 2;
      api.slideNodes().forEach((slide) => {
        const card = slide.firstElementChild as HTMLElement | null;
        if (!card) return;
        const rect = slide.getBoundingClientRect();
        const distance = Math.max(
          -1.5,
          Math.min(1.5, (rect.left + rect.width / 2 - center) / bounds.width),
        );
        card.style.transform = motion.matches
          ? "none"
          : `translateY(${distance * distance * 34}px) rotate(${distance * 16}deg)`;
      });
    };
    const scheduleDraw = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    const syncPlayback = () => {
      const reading =
        viewport.matches(":hover") || viewport.contains(document.activeElement);
      if (
        !motion.matches &&
        visible &&
        !manual &&
        !document.hidden &&
        !reading
      ) {
        autoScroll?.play();
      } else {
        autoScroll?.stop();
      }
      scheduleDraw();
    };
    const stopForInteraction = () => {
      manual = true;
      autoScroll?.stop();
    };
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) stopForInteraction();
    };
    const afterFocus = () => queueMicrotask(syncPlayback);
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry?.isIntersecting ?? false;
        syncPlayback();
      },
      { threshold: 0.15 },
    );
    observer.observe(viewport);
    api
      .on("scroll", scheduleDraw)
      .on("reInit", scheduleDraw)
      .on("pointerDown", stopForInteraction);
    motion.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    viewport.addEventListener("mouseenter", syncPlayback);
    viewport.addEventListener("mouseleave", syncPlayback);
    viewport.addEventListener("focusin", syncPlayback);
    viewport.addEventListener("focusout", afterFocus);
    viewport.addEventListener("wheel", onWheel, { passive: true });
    draw();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      api
        .off("scroll", scheduleDraw)
        .off("reInit", scheduleDraw)
        .off("pointerDown", stopForInteraction);
      motion.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
      viewport.removeEventListener("mouseenter", syncPlayback);
      viewport.removeEventListener("mouseleave", syncPlayback);
      viewport.removeEventListener("focusin", syncPlayback);
      viewport.removeEventListener("focusout", afterFocus);
      viewport.removeEventListener("wheel", onWheel);
      autoScroll?.stop();
    };
  }, [api]);

  return (
    <div
      className={`editorial-carousel editorial-carousel--${variant}`}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
    >
      <div
        ref={viewportRef}
        className="editorial-carousel__viewport"
        tabIndex={0}
        aria-label={`${label}: swipe, drag, or scroll to explore`}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget || !api) return;
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            api.plugins().autoScroll?.stop();
            if (event.key === "ArrowRight") api.scrollNext();
            else api.scrollPrev();
          }
        }}
      >
        <div className="editorial-carousel__track">
          {Children.map(children, (child, index) => (
            <div
              className="editorial-carousel__slide"
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${Children.count(children)}`}
            >
              <div className="editorial-carousel__card">{child}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
