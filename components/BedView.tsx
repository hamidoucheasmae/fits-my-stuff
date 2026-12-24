"use client";
import type { Model, Bed } from "@/lib/layout";

// Each piece seen from above on the print bed.
export default function BedView({ model, bed, color }: { model: Model; bed: Bed; color: string }) {
  const plates: { label: string; w: number; d: number; part: number; parts: number; boxIndex: number }[] = [];
  // Pieces map to the boxes that carry wells (plates or trays), bottom first.
  const wellBoxes = model.boxes.filter((b) => b.wells && b.wells.length);
  model.pieces.forEach((p, n) => {
    for (let i = 0; i < p.parts; i++) plates.push({ label: p.label, w: p.w / p.parts, d: p.d, part: i + 1, parts: p.parts, boxIndex: n });
  });
  return (
    <div className="plates">
      {plates.map((pl, n) => {
        const box = model.shape === "steps" ? null : wellBoxes[pl.boxIndex];
        const rot = pl.w > bed.x && pl.d <= bed.x;
        const w = rot ? pl.d : pl.w;
        const d = rot ? pl.w : pl.d;
        const ox = (bed.x - w) / 2;
        const oy = (bed.y - d) / 2;
        const xOff = (pl.part - 1) * pl.w;
        return (
          <figure key={n} className="plate">
            <svg viewBox={`-8 -8 ${bed.x + 16} ${bed.y + 16}`} role="img" aria-label={`${pl.label} on a ${bed.x} mm bed`}>
              <rect x={0} y={0} width={bed.x} height={bed.y} rx="8" className="bed" />
              <defs>
                <clipPath id={"pc" + n}>
                  <rect x={0} y={0} width={pl.w} height={pl.d} rx="3" />
                </clipPath>
              </defs>
              <g transform={rot ? `translate(${ox + w} ${oy}) rotate(90)` : `translate(${ox} ${oy})`}>
                <rect x={0} y={0} width={pl.w} height={pl.d} rx="3" fill={color} stroke="var(--ink)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
                <g clipPath={`url(#pc${n})`}>
                {(box?.wells || (model.shape === "steps" ? model.boxes.flatMap((b) => b.wells || []) : []))
                  .filter((wl) => wl.x - xOff + wl.r > 0 && wl.x - xOff - wl.r < pl.w)
                  .map((wl, m) => (
                    <circle key={m} cx={wl.x - xOff} cy={wl.y} r={wl.r} className="bedWell" vectorEffect="non-scaling-stroke" />
                  ))}
                </g>
              </g>
            </svg>
            <figcaption>
              {pl.label}
              {pl.parts > 1 ? `, part ${pl.part} of ${pl.parts}` : ""}
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
