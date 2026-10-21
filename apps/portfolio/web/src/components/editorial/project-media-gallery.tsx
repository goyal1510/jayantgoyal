"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";

export function ProjectMediaGallery({
  images,
  alt,
  eager = false,
}: {
  images: string[];
  alt: string;
  eager?: boolean;
}) {
  const sources =
    images.length > 0 ? images : ["/images/portfolio-light-desktop.png"];
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeIndex = Math.min(selectedIndex, sources.length - 1);

  return (
    <div className="project-media-gallery" aria-label={`${alt} screenshots`}>
      {sources.map((source, index) => (
        <img
          key={source}
          className={`project-media-gallery__image${
            index === activeIndex ? " project-media-gallery__image--active" : ""
          }`}
          src={source}
          alt={
            sources.length > 1
              ? `${alt} (${index + 1} of ${sources.length})`
              : alt
          }
          aria-hidden={index === activeIndex ? undefined : true}
          loading={eager || index === 0 ? "eager" : "lazy"}
        />
      ))}

      {sources.length > 1 ? (
        <div
          className="project-media-gallery__controls"
          aria-label="Screenshots"
        >
          {sources.map((source, index) => (
            <button
              key={source}
              type="button"
              aria-label={`Show screenshot ${index + 1}`}
              aria-pressed={index === activeIndex}
              onClick={() => setSelectedIndex(index)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
