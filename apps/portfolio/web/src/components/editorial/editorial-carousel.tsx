"use client";

import useEmblaCarousel from "embla-carousel-react";
import AutoScroll from "embla-carousel-auto-scroll";
import { WheelGesturesPlugin } from "embla-carousel-wheel-gestures";
import { Children, useEffect, type ReactNode } from "react";

/** Scrolls CD artwork with stable readable captions; manual input briefly pauses playback. */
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
      AutoScroll({
        speed: 0.85,
        startDelay: 0,
        playOnInit: false,
        stopOnInteraction: true,
        stopOnFocusIn: false,
      }),
      WheelGesturesPlugin({ forceWheelAxis: "x" }),
    ],
  );

  useEffect(() => {
    if (!api) return;
    const viewport = api.rootNode();
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const autoScroll = api.plugins().autoScroll;
    let visible = false;
    let dragging = false;
    let resumeTimer = 0;
    let coolingDown = false;

    const syncPlayback = () => {
      const focused = document.activeElement;
      const reading =
        focused instanceof HTMLElement &&
        viewport.contains(focused) &&
        focused.matches(":focus-visible");
      if (
        !motion.matches &&
        visible &&
        !dragging &&
        !coolingDown &&
        !document.hidden &&
        !reading
      ) {
        autoScroll?.play();
      } else {
        autoScroll?.stop();
      }
      viewport.dataset.playing = String(autoScroll?.isPlaying() ?? false);
    };
    const pauseDuringDrag = () => {
      dragging = true;
      window.clearTimeout(resumeTimer);
      autoScroll?.stop();
      viewport.dataset.playing = "false";
    };
    const resumeAfterInteraction = () => {
      dragging = false;
      coolingDown = true;
      autoScroll?.stop();
      viewport.dataset.playing = "false";
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => {
        coolingDown = false;
        syncPlayback();
      }, 1800);
    };
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY))
        resumeAfterInteraction();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target !== viewport ||
        !["ArrowLeft", "ArrowRight"].includes(event.key)
      )
        return;
      event.preventDefault();
      if (event.key === "ArrowRight") api.scrollNext();
      else api.scrollPrev();
      resumeAfterInteraction();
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
      .on("reInit", syncPlayback)
      .on("pointerDown", pauseDuringDrag)
      .on("pointerUp", resumeAfterInteraction);
    motion.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    viewport.addEventListener("keydown", onKeyDown);
    viewport.addEventListener("focusin", syncPlayback);
    viewport.addEventListener("focusout", afterFocus);
    viewport.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.clearTimeout(resumeTimer);
      observer.disconnect();
      api
        .off("reInit", syncPlayback)
        .off("pointerDown", pauseDuringDrag)
        .off("pointerUp", resumeAfterInteraction);
      motion.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
      viewport.removeEventListener("keydown", onKeyDown);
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
