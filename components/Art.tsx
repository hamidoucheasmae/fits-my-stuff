import type { ObjectType } from "@/lib/objects";

// An object's drawing, in its own little square (for buttons and lists).
export function ObjectIcon({ o, size = 56 }: { o: ObjectType; size?: number }) {
  const vbW = 100 * (1 + Math.max(o.hand, 0.3));
  return (
    <svg width={size} height={size} viewBox={`-6 -6 ${vbW + 12} 112`} aria-hidden="true" className="art">
      <g strokeWidth="5" strokeLinejoin="round" stroke="var(--ink)">
        {o.art.map(([d, f], n) => (
          <path key={n} d={d} fill={f} />
        ))}
      </g>
    </svg>
  );
}

// The same drawing placed in millimetres inside a bigger SVG.
// x, y = top-left corner in the parent's units; d, h = size in mm.
export function ObjectAt({ o, x, y, d, h, faded }: { o: ObjectType; x: number; y: number; d: number; h: number; faded?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${d / 100} ${h / 100})`} opacity={faded ? 0.45 : 1}>
      {o.art.map(([p, f], n) => (
        <path key={n} d={p} fill={f} stroke="var(--ink)" strokeWidth="2.2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      ))}
    </g>
  );
}
