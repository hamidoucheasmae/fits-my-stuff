// The layout engine: works out an organizer in millimetres from the
// objects, the chosen shape, the space it must fit and the printer bed.
// Everything here is plain maths, so the same numbers can later drive a
// real STL (for example OpenSCAD running in the browser).

import type { ObjectType } from "./objects";

export type Item = ObjectType & { d: number; h: number; sizeName: string };
export type Shape = "one" | "two" | "steps" | "sh2" | "sh3";
export type Space = { w: number; d: number; h: number; reserveW: number };
export type Bed = { x: number; y: number; z: number };

export type Box = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; wells?: { x: number; y: number; r: number }[] };
export type Placed = { item: Item; x: number; y: number; z: number; row: number; surf: number };
export type Piece = { w: number; d: number; h: number; label: string; parts: number };
export type Warn = { level: "stop" | "warn" | "info"; text: string; fix?: string };

export type Model = {
  shape: Shape;
  W: number;
  D: number;
  H: number; // organizer height, without the objects
  top: number; // highest point once the objects are in it
  boxes: Box[];
  placed: Placed[];
  pieces: Piece[];
  warns: Warn[];
  fitsSpace: boolean;
  fitsBed: boolean;
  ok: boolean;
};

export const SHAPES: { id: Shape; label: string; icon: string }[] = [
  { id: "one", label: "One row", icon: "M3 17H45V32H3ZM9 17V9H15V17M21 17V4H27V17M33 17V9H39V17" },
  { id: "two", label: "Two rows", icon: "M7 2H41V34H7ZM12 11a5 5 0 1 0 10 0a5 5 0 1 0-10 0M26 11a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 25a5 5 0 1 0 10 0a5 5 0 1 0-10 0M26 25a5 5 0 1 0 10 0a5 5 0 1 0-10 0" },
  { id: "steps", label: "Steps", icon: "M5 33V6H24V20H43V33Z" },
  { id: "sh2", label: "2 shelves", icon: "M7 12H41V33H7ZM13 12V4H20V12M27 12V7H35V12" },
  { id: "sh3", label: "3 shelves", icon: "M7 9H41V34H7ZM7 21.5H41M13 9V3H20V9M27 9V5H35V9" },
];

const WALL = 4;
const TRAY = 40; // tray height for rows
const SINK = 28; // how deep things sit in a tray
const PLATE = 12; // shelf plate thickness
const LIFT = 30; // room above the tallest thing to lift it out
const SIDE = 5; // shelf side wall

const cell = (i: Item) => Math.round(i.d * (1 + i.hand)) + 6;
const deep = (g: Item[]) => Math.max(...g.map((i) => i.d)) + 12;
const wide = (g: Item[]) => g.reduce((t, i) => t + cell(i), 0);

// Split items into n groups with similar widths, keeping their order.
function split(items: Item[], n: number): Item[][] {
  const groups: Item[][] = [];
  let left = items.slice();
  for (let k = n; k > 0; k--) groups.push(left.splice(0, Math.ceil(left.length / k)));
  return groups.filter((g) => g.length);
}

function rows(items: Item[], two: boolean): Omit<Model, "pieces" | "warns" | "fitsSpace" | "fitsBed" | "ok"> {
  const groups = two && items.length > 1 ? split(items, 2) : [items];
  const W = Math.max(...groups.map(wide)) + 2 * WALL;
  const depths = groups.map(deep);
  const D = depths.reduce((a, b) => a + b, 0) + WALL;
  const placed: Placed[] = [];
  const wells: Box["wells"] = [];
  let y = WALL;
  groups.forEach((g, r) => {
    let x = (W - wide(g)) / 2;
    const cy = y + depths[r] / 2;
    g.forEach((i) => {
      placed.push({ item: i, x: x + 3, y: cy, z: TRAY - SINK, row: groups.length - 1 - r, surf: TRAY });
      wells.push({ x: x + 3 + i.d / 2, y: cy, r: i.d / 2 + 2 });
      x += cell(i);
    });
    y += depths[r];
  });
  const top = Math.max(TRAY, ...placed.map((p) => p.z + p.item.h));
  return { shape: two ? "two" : "one", W, D, H: TRAY, top, boxes: [{ x0: 0, x1: W, y0: 0, y1: D, z0: 0, z1: TRAY, wells }], placed };
}

function steps(items: Item[]): Omit<Model, "pieces" | "warns" | "fitsSpace" | "fitsBed" | "ok"> {
  // Tall things go to the back step so everything stays visible.
  const sorted = items.slice().sort((a, b) => b.h - a.h);
  const groups = items.length > 1 ? split(sorted, 2) : [sorted];
  const back = groups[0];
  const fore = groups[1] || [];
  const W = Math.max(wide(back), fore.length ? wide(fore) : 0) + 2 * WALL;
  const Db = deep(back) + WALL;
  const Df = fore.length ? deep(fore) : 0;
  const HI = 80;
  const LO = TRAY;
  const placed: Placed[] = [];
  const place = (g: Item[], z: number, cy: number, row: number, wells: NonNullable<Box["wells"]>) => {
    let x = (W - wide(g)) / 2;
    g.forEach((i) => {
      placed.push({ item: i, x: x + 3, y: cy, z: z - SINK, row, surf: z });
      wells.push({ x: x + 3 + i.d / 2, y: cy, r: i.d / 2 + 2 });
      x += cell(i);
    });
  };
  const bw: NonNullable<Box["wells"]> = [];
  const fw: NonNullable<Box["wells"]> = [];
  place(back, HI, Db / 2, 1, bw);
  if (fore.length) place(fore, LO, Db + Df / 2, 0, fw);
  const boxes: Box[] = [{ x0: 0, x1: W, y0: 0, y1: Db, z0: 0, z1: HI, wells: bw }];
  if (fore.length) boxes.push({ x0: 0, x1: W, y0: Db, y1: Db + Df, z0: 0, z1: LO, wells: fw });
  const top = Math.max(HI, ...placed.map((p) => p.z + p.item.h));
  return { shape: "steps", W, D: Db + Df, H: HI, top, boxes, placed };
}

function shelves(items: Item[], levels: number, heavyLow: boolean) {
  const order = heavyLow ? items.slice().sort((a, b) => Number(!!a.heavy) - Number(!!b.heavy) || a.h - b.h) : items;
  // groups[0] is the top shelf.
  const groups = split(order, Math.min(levels, items.length));
  const W = Math.max(...groups.map(wide)) + 2 * SIDE;
  const D = Math.max(...groups.map(deep)) + WALL;
  const boxes: Box[] = [];
  const placed: Placed[] = [];
  const levelH: number[] = [];
  let z = 0;
  groups
    .slice()
    .reverse()
    .forEach((g, n) => {
      const isTop = n === groups.length - 1;
      const wells: NonNullable<Box["wells"]> = [];
      let x = (W - wide(g)) / 2;
      g.forEach((i) => {
        placed.push({ item: i, x: x + 3, y: D / 2, z: z + PLATE - 4, row: 0, surf: z + PLATE });
        wells.push({ x: x + 3 + i.d / 2, y: D / 2, r: i.d / 2 + 2 });
        x += cell(i);
      });
      boxes.push({ x0: 0, x1: W, y0: 0, y1: D, z0: z, z1: z + PLATE, wells });
      if (isTop) {
        levelH.push(PLATE);
        z += PLATE;
      } else {
        const clear = Math.max(...g.map((i) => i.h)) + 25;
        const a = z + PLATE;
        const b = a + clear;
        boxes.push({ x0: 0, x1: W, y0: 0, y1: WALL, z0: a, z1: b }, { x0: 0, x1: SIDE, y0: 0, y1: D, z0: a, z1: b }, { x0: W - SIDE, x1: W, y0: 0, y1: D, z0: a, z1: b });
        levelH.push(PLATE + clear);
        z = b;
      }
    });
  const top = Math.max(z, ...placed.map((p) => p.z + p.item.h));
  const heavyHigh = groups.slice(0, -1).some((g) => g.some((i) => i.heavy));
  return { base: { shape: (levels === 3 ? "sh3" : "sh2") as Shape, W, D, H: z, top, boxes, placed }, levelH, heavyHigh };
}

// Does a w x d x h piece fit the bed? Returns how many parts along its width.
function onBed(w: number, d: number, h: number, bed: Bed) {
  if (h > bed.z) return { ok: false, parts: 1, tall: true };
  if ((w <= bed.x && d <= bed.y) || (d <= bed.x && w <= bed.y)) return { ok: true, parts: 1, tall: false };
  const short = Math.min(w, d);
  const long = Math.max(w, d);
  if (short <= Math.min(bed.x, bed.y)) return { ok: true, parts: Math.ceil(long / Math.max(bed.x, bed.y)), tall: false };
  return { ok: false, parts: 1, tall: false };
}

export function build(items: Item[], shape: Shape, space: Space, bed: Bed, heavyLow = true): Model | null {
  if (!items.length) return null;
  let base: Omit<Model, "pieces" | "warns" | "fitsSpace" | "fitsBed" | "ok">;
  let levelH: number[] = [];
  let heavyHigh = false;
  if (shape === "one" || shape === "two") {
    base = rows(items, shape === "two");
    levelH = [TRAY];
  } else if (shape === "steps") {
    base = steps(items);
    levelH = [base.H];
  } else {
    const s = shelves(items, shape === "sh3" ? 3 : 2, heavyLow);
    base = s.base;
    levelH = s.levelH;
    heavyHigh = s.heavyHigh;
  }
  const { W, D, top } = base;
  const warns: Warn[] = [];

  // 1. The space.
  const availW = space.w - space.reserveW - (space.reserveW ? 10 : 0);
  let fitsSpace = true;
  if (W > availW) {
    fitsSpace = false;
    warns.push({
      level: "stop",
      text: `Too wide for your space: it needs ${W} mm and you have ${availW} mm${space.reserveW ? " next to the machine" : ""}.`,
      fix: shape === "sh3" ? "Remove something, or make the space wider." : "Try shelves: they are narrower.",
    });
  }
  if (D > space.d) {
    fitsSpace = false;
    warns.push({ level: "stop", text: `Too deep: it needs ${D} mm and you have ${space.d} mm.`, fix: "Try one row, or a smaller size." });
  }
  if (space.h > 0 && top + LIFT > space.h) {
    fitsSpace = false;
    const tallest = base.placed.reduce((a, b) => (a.z + a.item.h > b.z + b.item.h ? a : b));
    warns.push({
      level: "stop",
      text: `Too tall for the space: the ${tallest.item.name.toLowerCase()} reaches ${Math.round(top)} mm, plus ${LIFT} mm to lift it out, and you have ${space.h} mm.`,
      fix: shape.startsWith("sh") ? "Try one row or two rows: they stay low." : "Pick a smaller size, or move the tallest thing out.",
    });
  }

  // 2. The printer.
  let fitsBed = true;
  const pieces: Piece[] = [];
  levelH.forEach((h, n) => {
    const r = onBed(W, D, h, bed);
    const label = levelH.length === 1 ? "Organizer" : n === levelH.length - 1 ? "Top shelf" : n === 0 ? "Bottom shelf" : "Middle shelf";
    pieces.push({ w: W, d: D, h, label, parts: r.parts });
    if (!r.ok) {
      fitsBed = false;
      warns.push({
        level: "stop",
        text: r.tall ? `The ${label.toLowerCase()} is ${h} mm tall: your printer goes up to ${bed.z} mm.` : `The ${label.toLowerCase()} is too big for your print bed, even in parts.`,
        fix: r.tall ? "Try more shelves, so each piece is lower." : "Try shelves, or a printer with a bigger bed.",
      });
    }
  });

  // 3. Safety and comfort.
  if (heavyHigh) warns.push({ level: "warn", text: "Something heavy is on a high shelf.", fix: "Turn on Heavy things at the bottom." });
  if (base.H > 2.2 * D && shape.startsWith("sh")) warns.push({ level: "warn", text: `Tall and thin: ${Math.round(base.H)} mm high on a ${D} mm base can tip over.`, fix: "Screw it to the wall, or try 2 shelves." });
  if (items.some((i) => i.hot)) warns.push({ level: "warn", text: "A hot moka pot can soften PLA.", fix: "Print the moka part in PETG, or let the pot cool first." });

  // 4. Good to know.
  const split2 = pieces.filter((p) => p.parts > 1);
  split2.forEach((p) => warns.push({ level: "info", text: `${p.label} prints in ${p.parts} parts that clip together, because it is wider than your bed.` }));
  if (pieces.length > 1) warns.push({ level: "info", text: `Prints in ${pieces.length} pieces that stack.` });

  return { ...base, pieces, warns, fitsSpace, fitsBed, ok: fitsSpace && fitsBed };
}

// Try every shape and pick the one that fits best.
export function bestFit(items: Item[], space: Space, bed: Bed, heavyLow = true) {
  const all = SHAPES.map((s) => build(items, s.id, space, bed, heavyLow)).filter((m): m is Model => !!m);
  const ok = all.filter((m) => m.ok);
  const score = (m: Model) => m.warns.filter((w) => w.level === "warn").length * 1000 + m.pieces.reduce((t, p) => t + p.parts, 0) * 120 + (m.W * m.D) / 1000;
  ok.sort((a, b) => score(a) - score(b));
  return { best: ok[0] || null, all };
}

export const LIFT_MM = LIFT;
