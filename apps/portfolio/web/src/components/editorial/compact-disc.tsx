/* eslint-disable @next/next/no-img-element */

/** Decorative CD artwork; the linked title and description remain outside the spinning surface. */
export function CompactDisc({
  label,
  artwork,
  index,
}: {
  label: string;
  artwork?: string;
  index: number;
}) {
  return (
    <div
      className={`compact-disc${artwork ? " compact-disc--artwork" : ""}`}
      aria-hidden="true"
    >
      <div className="compact-disc__surface">
        {artwork ? (
          <img src={artwork} alt="" loading="lazy" draggable={false} />
        ) : null}
        <span className="compact-disc__edition">
          {String(index + 1).padStart(2, "0")} / Jayant
        </span>
        <span className="compact-disc__label">{label}</span>
        <span className="compact-disc__hub" />
      </div>
    </div>
  );
}
