"use client";
import type { Model } from "@/lib/layout";

type Props = { model: Model; color: { top: string; left: string; right: string }; name: string; showItems: boolean };

const C = Math.cos(Math.PI / 6);

// A drawn 3D view (isometric), worked out from the same millimetres as the layout.
export default function Iso({ model, color, name, showItems }: Props) {
  const { W, D } = model;
  const Ht = showItems ? model.top : model.H;
  const k = 1;
  const P = (x: number, y: number, z: number): [number, number] => [(x - y) * C * k, (x + y) * 0.5 * k - z * k];
  // Bounds
  const pts = [P(0, D, 0), P(W, 0, 0), P(W, D, 0), P(0, 0, Ht), P(W, 0, Ht), P(0, D, Ht)];
  const minX = Math.min(...pts.map((p) => p[0]));
  const maxX = Math.max(...pts.map((p) => p[0]));
  const minY = Math.min(...pts.map((p) => p[1]));
  const maxY = Math.max(...pts.map((p) => p[1]));
  const pad = Math.max(maxX - minX, maxY - minY) * 0.08;
  const vb = `${minX - pad} ${minY - pad} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2}`;
  const s = (a: [number, number]) => `${a[0].toFixed(1)} ${a[1].toFixed(1)}`;
  const poly = (a: [number, number][]) => "M" + a.map(s).join("L") + "Z";

  // Draw order: level by level (shelves bottom up, steps back to front),
  // and in each level: floor and back walls, then the objects, then the right wall.
  type Shape = { level: number; sub: number; depth: number; node: React.ReactNode };
  const shapes: Shape[] = [];
  const isSteps = model.shape === "steps";
  const floors = model.boxes.filter((b) => b.wells && b.wells.length);
  const floorRank = (b: (typeof model.boxes)[number]) =>
    isSteps ? model.boxes.indexOf(b) : floors.slice().sort((a, c) => a.z0 - c.z0).indexOf(b);
  const levelOfZ = (z: number, y?: number) => {
    const f = floors.find((b) => Math.abs(b.z1 - z) < 0.5 && (y === undefined || (y >= b.y0 && y <= b.y1)));
    return f ? floorRank(f) : 0;
  };
  model.boxes.forEach((b, n) => {
    const thinX = b.x1 - b.x0 < 10;
    const thinY = b.y1 - b.y0 < 10;
    const hasWells = !!(b.wells && b.wells.length);
    const level = hasWells ? floorRank(b) : levelOfZ(b.z0);
    const sub = thinX && b.x0 > 0 ? 2 : 0;
    const depth = hasWells ? 2 : thinY ? 0 : 1;
    const top = poly([P(b.x0, b.y0, b.z1), P(b.x1, b.y0, b.z1), P(b.x1, b.y1, b.z1), P(b.x0, b.y1, b.z1)]);
    const left = poly([P(b.x0, b.y1, b.z0), P(b.x1, b.y1, b.z0), P(b.x1, b.y1, b.z1), P(b.x0, b.y1, b.z1)]);
    const right = poly([P(b.x1, b.y0, b.z0), P(b.x1, b.y1, b.z0), P(b.x1, b.y1, b.z1), P(b.x1, b.y0, b.z1)]);
    const wells = (b.wells || []).map((w, m) => {
      const ring: [number, number][] = [];
      for (let a = 0; a < 28; a++) {
        const t = (a / 28) * Math.PI * 2;
        ring.push(P(w.x + Math.cos(t) * w.r, w.y + Math.sin(t) * w.r, b.z1));
      }
      return <path key={m} d={poly(ring)} className="well" />;
    });
    shapes.push({
      level,
      sub,
      depth,
      node: (
        <g key={"b" + n}>
          <path d={left} fill={color.left} />
          <path d={right} fill={color.right} />
          <path d={top} fill={color.top} />
          {wells}
        </g>
      ),
    });
  });

  if (showItems) {
    model.placed.forEach((p, n) => {
      const r = p.item.d / 2;
      const cx = p.x + r;
      const z0 = p.surf;
      const z1 = p.z + p.item.h;
      if (z1 <= z0) return;
      const ring = (z: number) => {
        const a: [number, number][] = [];
        for (let i = 0; i < 36; i++) {
          const t = (i / 36) * Math.PI * 2;
          a.push(P(cx + Math.cos(t) * r, p.y + Math.sin(t) * r, z));
        }
        return a;
      };
      const low = ring(z0);
      const high = ring(z1);
      // Outline: the front half of the bottom circle, then up and across the top.
      const [lx] = low.reduce((m, q) => (q[0] < m[0] ? q : m));
      const [rx] = low.reduce((m, q) => (q[0] > m[0] ? q : m));
      const cyS = (low.reduce((t, q) => t + q[1], 0) / low.length);
      const frontLow = low.filter((q) => q[1] >= cyS).sort((a, b) => a[0] - b[0]);
      const backHigh = high.filter((q) => q[1] <= cyS - (z1 - z0) * k).sort((a, b) => b[0] - a[0]);
      const dz = (z1 - z0) * k;
      const body = poly([[lx, cyS], ...frontLow, [rx, cyS], [rx, cyS - dz], ...backHigh, [lx, cyS - dz]]);
      shapes.push({
        level: levelOfZ(p.surf, p.y),
        sub: 1,
        depth: cx + p.y,
        node: (
          <g key={"i" + n} className="isoItem">
            <path d={body} />
            <path d={poly(high)} className="isoItemTop" />
          </g>
        ),
      });
    });
  }
  shapes.sort((a, b) => a.level - b.level || a.sub - b.sub || a.depth - b.depth);

  // The name, written on the front face of the lowest, most forward box.
  const front = model.boxes.reduce((a, b) => (b.y1 > a.y1 || (b.y1 === a.y1 && b.z0 < a.z0) ? b : a), model.boxes[0]);
  const fh = front.z1 - front.z0;
  const textSize = Math.min(fh * 0.6, (front.x1 - front.x0) / Math.max(4, name.length * 0.62));
  const [e, f] = P(0, front.y1, 0);
  const matrix = `matrix(${C * k} ${0.5 * k} 0 ${k} ${e} ${f})`;

  return (
    <svg viewBox={vb} className="iso" role="img" aria-label="3D view of the organizer">
      <g stroke="var(--ink)" strokeWidth="2.2" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
        {shapes.map((x) => x.node)}
      </g>
      {name.trim() && (
        <text transform={matrix} x={(front.x0 + front.x1) / 2} y={-(front.z0 + fh / 2)} fontSize={textSize} textAnchor="middle" dominantBaseline="central" className="isoName">
          {name.trim()}
        </text>
      )}
    </svg>
  );
}
