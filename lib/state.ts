"use client";
import { useEffect, useRef, useState } from "react";
import { OBJECTS, OBJ, MACHINES, PRINTERS, COLORS } from "./objects";
import type { Item, Shape, Space, Bed } from "./layout";

export type View = "home" | "make" | "designs" | "doctor" | "about";
export const VIEWS: View[] = ["home", "make", "designs", "doctor", "about"];

export type State = {
  step: number;
  space: { w: number; d: number; h: number; preset: string };
  machine: string;
  machineW: number;
  printer: string;
  picked: string[];
  sizes: Record<string, { n: number; d: number; h: number }>;
  shape: Shape;
  auto: boolean;
  heavyLow: boolean;
  color: number;
  name: string;
  showItems: boolean;
  lib: { o: string; size: string; kind: string; site: string };
};

const sizes: State["sizes"] = {};
OBJECTS.forEach((o) => {
  const z = o.sizes[o.start];
  sizes[o.id] = { n: o.start, d: z.d, h: z.h };
});

export const DEFAULT: State = {
  step: 0,
  space: { w: 600, d: 300, h: 450, preset: "cabinet" },
  machine: "none",
  machineW: 200,
  printer: "bambu",
  picked: ["moka", "tamper", "cups", "beans"],
  sizes,
  shape: "two",
  auto: true,
  heavyLow: true,
  color: 0,
  name: "",
  showItems: true,
  lib: { o: "", size: "", kind: "", site: "" },
};

const KEY = "fits-my-stuff-v1";

type Hot = { snapshot?: (f: () => unknown) => void; ready?: (f: (d: unknown) => void) => void; data?: unknown };
declare global {
  interface Window {
    claude?: { hot?: Hot };
  }
}

function merge(saved: unknown): State {
  if (!saved || typeof saved !== "object") return DEFAULT;
  const s = saved as Partial<State>;
  return {
    ...DEFAULT,
    ...s,
    space: { ...DEFAULT.space, ...(s.space || {}) },
    sizes: { ...DEFAULT.sizes, ...(s.sizes || {}) },
    lib: { ...DEFAULT.lib, ...(s.lib || {}) },
    picked: Array.isArray(s.picked) ? s.picked.filter((id) => OBJ[id]) : DEFAULT.picked,
  };
}

// State that survives a reload (this browser only).
export function useStore() {
  const [state, setState] = useState<State>(DEFAULT);
  const loaded = useRef(false);
  const ref = useRef(state);
  ref.current = state;

  useEffect(() => {
    let saved: unknown = null;
    try {
      saved = JSON.parse(localStorage.getItem(KEY) || "null");
    } catch {}
    const hot = typeof window !== "undefined" ? window.claude?.hot : undefined;
    if (hot?.data && typeof hot.data === "object") saved = hot.data;
    setState(merge(saved));
    loaded.current = true;
    hot?.snapshot?.(() => ref.current);
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  const set = (patch: Partial<State> | ((s: State) => Partial<State>)) =>
    setState((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));
  const reset = () => setState(DEFAULT);
  return { state, set, reset };
}

export function itemsOf(s: State): Item[] {
  return s.picked.map((id) => {
    const o = OBJ[id];
    const z = s.sizes[id] || { n: o.start, d: o.sizes[o.start].d, h: o.sizes[o.start].h };
    return { ...o, d: z.d, h: z.h, sizeName: z.n >= 0 ? o.sizes[z.n].name : `${o.name.toLowerCase()} (your size)` };
  });
}

export function spaceOf(s: State): Space {
  const m = MACHINES.find((x) => x.id === s.machine) || MACHINES[0];
  const reserveW = m.id === "custom" ? s.machineW : m.w;
  return { w: s.space.w, d: s.space.d, h: s.space.h, reserveW };
}

export function machineOf(s: State) {
  const m = MACHINES.find((x) => x.id === s.machine) || MACHINES[0];
  if (m.id === "none") return null;
  return { label: m.brand && !m.label.startsWith(m.brand) ? `${m.brand} ${m.label}` : m.label, w: m.id === "custom" ? s.machineW : m.w, h: m.h, d: m.d, kind: m.kind, body: m.body };
}

export function bedOf(s: State): Bed & { label: string } {
  const p = PRINTERS.find((x) => x.id === s.printer) || PRINTERS[2];
  return { x: p.x, y: p.y, z: p.z, label: p.label };
}

export const colorOf = (s: State) => COLORS[s.color] || COLORS[0];
