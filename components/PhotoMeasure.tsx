"use client";
// Measure a thing from one photo: a bank or loyalty card in the same photo
// gives the scale (every such card is 85.6 x 54 mm). The photo never leaves
// the device: it is read in the browser and forgotten when you close this.

import { useEffect, useRef, useState } from "react";

type Box = { x: number; y: number; w: number; h: number }; // shares of the photo, 0 to 1
type Props = { name: string; onUse: (d: number, h: number) => void; onClose: () => void };

const CARD_LONG = 85.6;
const CARD_SHORT = 54;

export default function PhotoMeasure({ name, onUse, onClose }: Props) {
  const [url, setUrl] = useState("");
  const [nat, setNat] = useState({ w: 4, h: 3 });
  const [card, setCard] = useState<Box>({ x: 0.06, y: 0.6, w: 0.24, h: 0.2 });
  const [obj, setObj] = useState<Box>({ x: 0.4, y: 0.12, w: 0.34, h: 0.76 });
  const [long, setLong] = useState(true);
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const pick = (f?: File) => {
    if (!f) return;
    if (url) URL.revokeObjectURL(url);
    setUrl(URL.createObjectURL(f));
  };
  const loaded = (img: HTMLImageElement) => {
    const w = img.naturalWidth || 4;
    const h = img.naturalHeight || 3;
    setNat({ w, h });
    // Start the card box at a card's shape for this photo.
    const cw = 0.24;
    setCard({ x: 0.06, y: 0.62, w: cw, h: Math.min(0.3, (cw * w * (long ? CARD_SHORT / CARD_LONG : CARD_LONG / CARD_SHORT)) / h) });
  };

  const cardMM = long ? CARD_LONG : CARD_SHORT;
  const mmPerPx = cardMM / Math.max(1, card.w * nat.w);
  const d = Math.round(obj.w * nat.w * mmPerPx);
  const h = Math.round(obj.h * nat.h * mmPerPx);

  // Drag to move a box, or drag its corner to resize it.
  const drag = (which: "card" | "obj", mode: "move" | "size") => (e: React.PointerEvent) => {
    const el = frame.current;
    if (!el) return;
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    const r = el.getBoundingClientRect();
    const start = { x: e.clientX, y: e.clientY };
    const b0 = which === "card" ? card : obj;
    const setB = which === "card" ? setCard : setObj;
    const move = (ev: PointerEvent) => {
      const dx = (ev.clientX - start.x) / r.width;
      const dy = (ev.clientY - start.y) / r.height;
      if (mode === "move") setB({ ...b0, x: clamp(b0.x + dx, 0, 1 - b0.w), y: clamp(b0.y + dy, 0, 1 - b0.h) });
      else setB({ ...b0, w: clamp(b0.w + dx, 0.03, 1 - b0.x), h: clamp(b0.h + dy, 0.03, 1 - b0.y) });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  // Arrow keys move a box; with Shift they resize it.
  const keys = (which: "card" | "obj") => (e: React.KeyboardEvent) => {
    const step = 0.01;
    const k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!k) return;
    e.preventDefault();
    const setB = which === "card" ? setCard : setObj;
    setB((b) =>
      e.shiftKey
        ? { ...b, w: clamp(b.w + k[0], 0.03, 1 - b.x), h: clamp(b.h + k[1], 0.03, 1 - b.y) }
        : { ...b, x: clamp(b.x + k[0], 0, 1 - b.w), y: clamp(b.y + k[1], 0, 1 - b.h) },
    );
  };

  const box = (which: "card" | "obj", b: Box, text: string) => (
    <div
      className={"pmBox " + (which === "card" ? "pmCard" : "pmObj")}
      style={{ left: b.x * 100 + "%", top: b.y * 100 + "%", width: b.w * 100 + "%", height: b.h * 100 + "%" }}
      tabIndex={0}
      role="group"
      aria-label={`${text}. Drag to move, drag the corner to resize. Arrow keys move it, Shift and arrows resize it.`}
      onPointerDown={drag(which, "move")}
      onKeyDown={keys(which)}
    >
      <span className="pmTag">{text}</span>
      <span className="pmHandle" onPointerDown={(e) => { e.stopPropagation(); drag(which, "size")(e); }} aria-hidden="true" />
    </div>
  );

  return (
    <div className="pm">
      <div className="pmHead">
        <b>Measure your {name.toLowerCase()} from a photo</b>
        <button type="button" className="pmX" onClick={onClose} aria-label="Close photo measuring">
          ✕
        </button>
      </div>
      {!url ? (
        <div className="pmStart">
          <svg width="230" height="120" viewBox="0 0 230 120" aria-hidden="true">
            <g stroke="#16181d" strokeWidth="2.5" strokeLinejoin="round">
              <path d="M4 112H226" />
              <path d="M30 112V70H88V112Z" fill="#2743e0" />
              <path d="M36 80H72M36 90H60" stroke="#fff" />
              <path d="M124 112V40Q124 26 138 26H170Q184 26 184 40V112Z" fill="#ff8a3d" />
              <path d="M184 52Q206 52 206 72T184 92" fill="none" strokeWidth="6" />
            </g>
          </svg>
          <ol className="pmTips">
            <li>Stand any bank, loyalty or ID card next to it. Every one is 86 × 54 mm.</li>
            <li>Take the photo straight from the front, with both at the same distance.</li>
          </ol>
          <label className="primary pmPick">
            Take or choose a photo
            <input type="file" accept="image/*" capture="environment" onChange={(e) => pick(e.target.files?.[0])} />
          </label>
          <p className="pmPrivate">The photo stays on your device. Nothing is uploaded.</p>
        </div>
      ) : (
        <>
          <p className="pmHint">Drag the blue box over the card and the orange box around your {name.toLowerCase()}. Drag a corner to resize.</p>
          <div className="pmFrame" ref={frame}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={`Your photo of the ${name.toLowerCase()} with a card`} onLoad={(e) => loaded(e.currentTarget)} draggable={false} />
            {box("card", card, `Card · ${Math.round(cardMM)} mm`)}
            {box("obj", obj, name)}
          </div>
          <div className="chips pmSide" role="group" aria-label="How the card stands">
            <button type="button" className={"chip" + (long ? " on" : "")} aria-pressed={long} onClick={() => setLong(true)}>
              Card lying long (86 mm across)
            </button>
            <button type="button" className={"chip" + (!long ? " on" : "")} aria-pressed={!long} onClick={() => setLong(false)}>
              Card standing up (54 mm across)
            </button>
          </div>
          <div className="pmResult" aria-live="polite">
            <span>
              <b>{d} mm</b> wide
            </span>
            <span>
              <b>{h} mm</b> high
            </span>
          </div>
          <p className="pmPrivate">A photo is close, not exact. Add a few mm if it will be a tight fit.</p>
          <div className="pmActions">
            <label className="ghost pmPick">
              Another photo
              <input type="file" accept="image/*" capture="environment" onChange={(e) => pick(e.target.files?.[0])} />
            </label>
            <button type="button" className="primary" onClick={() => onUse(clamp(d, 30, 250), clamp(h, 30, 450))}>
              Use these sizes
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function clamp(v: number, a: number, b: number) {
  return Math.min(b, Math.max(a, v));
}
