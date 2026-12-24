"use client";
import type { Model, Space } from "@/lib/layout";
import { ObjectAt } from "./Art";

type Props = {
  model: Model | null;
  space: Space;
  machine: { label: string; w: number; h: number } | null;
  color: { top: string; left: string; right: string };
};

// A to-scale front view: the space, the machine already there, and the organizer.
export default function FrontView({ model, space, machine, color }: Props) {
  const openTop = space.h <= 0;
  const top = model ? model.top : 0;
  const spaceH = openTop ? Math.max(top + 120, 320) : space.h;
  const orgX = machine && machine.w ? machine.w + 10 : 0;
  const needW = model ? orgX + model.W : 0;
  const worldW = Math.max(space.w, needW) + 40;
  const worldH = Math.max(spaceH, top + 40, machine ? Math.min(machine.h, spaceH + 60) : 0) + 70;
  const pad = worldW * 0.08;
  const vbW = worldW + pad * 2;
  const vbH = worldH + pad * 1.6;
  const fs = Math.max(14, vbW / 26);
  const ground = vbH - pad * 0.9;
  const X0 = pad;
  const Y = (z: number) => ground - z;
  const bad = model ? !model.fitsSpace : false;

  // Draw order: things further back first.
  type El = { key: number; node: React.ReactNode };
  const els: El[] = [];
  if (model) {
    model.boxes.forEach((b, n) =>
      els.push({
        key: b.y1,
        node: (
          <rect
            key={"b" + n}
            x={X0 + orgX + b.x0}
            y={Y(b.z1)}
            width={b.x1 - b.x0}
            height={b.z1 - b.z0}
            fill={b.y1 - b.y0 < 10 ? color.right : color.top}
            stroke="var(--ink)"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
            rx="2"
          />
        ),
      })
    );
    model.placed.forEach((p, n) =>
      els.push({
        key: p.y - 0.5,
        node: <ObjectAt key={"i" + n} o={p.item} x={X0 + orgX + p.x} y={Y(p.z + p.item.h)} d={p.item.d} h={p.item.h} />,
      })
    );
  }
  els.sort((a, b) => a.key - b.key);

  const dim = (x1: number, x2: number, y: number, label: string, cls = "") => (
    <g className={"dim " + cls}>
      <path d={`M${x1} ${y}H${x2}M${x1} ${y - fs * 0.35}V${y + fs * 0.35}M${x2} ${y - fs * 0.35}V${y + fs * 0.35}`} vectorEffect="non-scaling-stroke" />
      <text x={(x1 + x2) / 2} y={y - fs * 0.45} fontSize={fs} textAnchor="middle">
        {label}
      </text>
    </g>
  );

  return (
    <svg viewBox={`0 0 ${vbW} ${vbH}`} className="front" role="img" aria-label={model ? `Front view: organizer ${model.W} mm wide in a ${space.w} mm space` : "Front view of your space"}>
      {/* cabinet above */}
      {!openTop && <rect x={X0 - pad} y={0} width={vbW} height={Y(space.h)} className="cabinet" />}
      {!openTop && <path d={`M${X0 - pad} ${Y(space.h)}H${vbW}`} className="edge" vectorEffect="non-scaling-stroke" />}
      {/* counter */}
      <rect x={0} y={ground} width={vbW} height={vbH - ground} className="counter" />
      <path d={`M0 ${ground}H${vbW}`} className="edge" vectorEffect="non-scaling-stroke" />
      {/* the space */}
      <rect
        x={X0}
        y={Y(spaceH)}
        width={space.w}
        height={spaceH}
        className={bad ? "space bad" : "space"}
        vectorEffect="non-scaling-stroke"
      />
      {openTop && (
        <text x={X0 + space.w / 2} y={Y(spaceH) + fs * 1.4} fontSize={fs * 0.85} textAnchor="middle" className="hint">
          open above
        </text>
      )}
      {/* machine */}
      {machine && machine.w > 0 && (
        <g>
          <rect x={X0} y={Y(Math.min(machine.h, spaceH + 50))} width={machine.w} height={Math.min(machine.h, spaceH + 50)} rx="10" className="machine" vectorEffect="non-scaling-stroke" />
          <rect x={X0 + machine.w * 0.2} y={Y(Math.min(machine.h, spaceH) * 0.55)} width={machine.w * 0.6} height={machine.w * 0.35} rx="6" className="machineCup" vectorEffect="non-scaling-stroke" />
          <text x={X0 + machine.w / 2} y={Y(Math.min(machine.h, spaceH) * 0.8)} fontSize={fs * 0.8} textAnchor="middle" className="machineLabel">
            {machine.label}
          </text>
        </g>
      )}
      {els.map((e) => e.node)}
      {/* dimensions */}
      {dim(X0, X0 + space.w, Y(spaceH) - fs * 0.9, `${space.w} mm space`)}
      {model && dim(X0 + orgX, X0 + orgX + model.W, ground + fs * 1.5, `${model.W} mm`, bad && model.W + orgX > space.w ? "badDim" : "")}
      {model && (
        <g className="dim">
          <path d={`M${X0 + orgX + model.W + fs * 0.8} ${Y(top)}V${ground}`} vectorEffect="non-scaling-stroke" />
          <text x={X0 + orgX + model.W + fs * 1.2} y={Y(top / 2)} fontSize={fs} dominantBaseline="middle">
            {Math.round(top)} mm
          </text>
        </g>
      )}
      {!openTop && (
        <text x={X0 + space.w - fs * 0.4} y={Y(space.h) + fs * 1.2} fontSize={fs * 0.8} textAnchor="end" className="hint">
          {space.h} mm high
        </text>
      )}
    </svg>
  );
}
