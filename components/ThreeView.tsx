"use client";
// A real 3D view you can turn: the organizer, the user's things and a little
// kitchen corner (tiled wall, speckled counter), all built from the same
// millimetres as the layout engine. three.js is loaded only on this step.

import { useEffect, useRef, useState, type ReactNode } from "react";
import type * as T from "three";
import type { Model, Placed, Space } from "@/lib/layout";

type Color = { top: string; left: string; right: string };
type Machine = { label: string; w: number; h: number; d: number; kind?: string; body?: string } | null;
export type Focus = "space" | "things";
type Props = { model: Model | null; space: Space; machine: Machine; color: Color; name: string; showItems: boolean; focus: Focus; fallback?: ReactNode };

type Kit = {
  THREE: typeof T;
  renderer: T.WebGLRenderer;
  scene: T.Scene;
  camera: T.PerspectiveCamera;
  controls: import("three/examples/jsm/controls/OrbitControls.js").OrbitControls;
  RoundedBox: typeof import("three/examples/jsm/geometries/RoundedBoxGeometry.js").RoundedBoxGeometry;
  CSS2DObject: typeof import("three/examples/jsm/renderers/CSS2DRenderer.js").CSS2DObject;
  labels: import("three/examples/jsm/renderers/CSS2DRenderer.js").CSS2DRenderer;
  world: T.Group;
  key: T.DirectionalLight;
  dirty: boolean;
  home: () => void;
  tex: { tiles?: T.Texture; speck?: T.Texture };
  shown: Set<string>; // things already in the scene, so only new ones drop in
  anims: { obj: T.Object3D; y: number; t0: number }[];
  view?: { focus: Focus; rad: number };
  tween?: { t0: number; from: [T.Vector3, T.Vector3]; to: [T.Vector3, T.Vector3] };
  still: boolean; // reduced motion
};

// Seeded random, so the speckles and tiles look the same on every visit.
function rnd(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

function tilesTexture(THREE: typeof T) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#e8efe9";
  g.fillRect(0, 0, 512, 512);
  const r = rnd(7);
  const n = 4;
  const s = 512 / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const l = 34 + r() * 8;
      g.fillStyle = `hsl(${176 + r() * 8}, ${42 + r() * 10}%, ${l}%)`;
      g.fillRect(i * s + 5, j * s + 5, s - 10, s - 10);
      const grad = g.createLinearGradient(i * s, j * s, i * s + s, j * s + s);
      grad.addColorStop(0, "rgba(255,255,255,0.16)");
      grad.addColorStop(0.5, "rgba(255,255,255,0)");
      grad.addColorStop(1, "rgba(0,0,0,0.08)");
      g.fillStyle = grad;
      g.fillRect(i * s + 5, j * s + 5, s - 10, s - 10);
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function speckleTexture(THREE: typeof T) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#eee8df";
  g.fillRect(0, 0, 512, 512);
  const r = rnd(11);
  const cols = ["#3b3631", "#8c8276", "#b9afa3", "#5d544b", "#d6cdc1"];
  for (let k = 0; k < 2600; k++) {
    g.fillStyle = cols[Math.floor(r() * cols.length)];
    g.globalAlpha = 0.35 + r() * 0.6;
    const s = 1 + r() * 2.6;
    g.beginPath();
    g.ellipse(r() * 512, r() * 512, s, s * (0.6 + r() * 0.5), r() * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Lathe from [radius share, height share] points.
function lathe(THREE: typeof T, pts: [number, number][], R: number, H: number, seg = 40) {
  return new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(Math.max(r * R, 0.01), y * H)),
    seg,
  );
}

function handle(THREE: typeof T, from: T.Vector3, out: number, low: number, high: number, thick: number, mat: T.Material) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(from.x, high, 0),
    new THREE.Vector3(from.x + out * 0.75, high - (high - low) * 0.05, 0),
    new THREE.Vector3(from.x + out, (high + low) / 2, 0),
    new THREE.Vector3(from.x + out * 0.7, low + (high - low) * 0.05, 0),
    new THREE.Vector3(from.x, low, 0),
  ]);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 32, thick, 10, false), mat);
}

// One lifelike object, standing on y = 0, centred on its own axis.
function buildObject(THREE: typeof T, p: Placed): T.Group {
  const g = new THREE.Group();
  const id = p.item.id;
  const d = p.item.d;
  const h = p.item.h;
  const R = d / 2;
  const add = (m: T.Mesh) => {
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const steel = new THREE.MeshStandardMaterial({ color: "#c9ccd1", metalness: 0.9, roughness: 0.28 });
  const alu = new THREE.MeshStandardMaterial({ color: "#b9bcc0", metalness: 0.85, roughness: 0.38 });
  const black = new THREE.MeshStandardMaterial({ color: "#1c1c1e", roughness: 0.6 });
  const ceramic = new THREE.MeshStandardMaterial({ color: "#f7f5f1", roughness: 0.25 });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.04, transmission: 0.92, thickness: 2, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const wood = new THREE.MeshStandardMaterial({ color: "#7a4a2a", roughness: 0.55 });

  switch (id) {
    case "moka": {
      const body = lathe(THREE, [[0, 0], [0.74, 0], [0.8, 0.02], [0.86, 0.43], [0.66, 0.47], [0.64, 0.5], [0.72, 0.52], [0.9, 0.86], [0.92, 0.88], [0.55, 0.92], [0.22, 0.96], [0, 0.97]], R, h, 8);
      add(new THREE.Mesh(body, alu));
      add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.13, 16, 12), black)).position.set(0, h * 0.97, 0);
      add(handle(THREE, new THREE.Vector3(R * 0.82, 0, 0), R * 0.62, h * 0.58, h * 0.86, R * 0.09, black));
      const spout = add(new THREE.Mesh(new THREE.ConeGeometry(R * 0.16, R * 0.34, 8), alu));
      spout.position.set(-R * 0.93, h * 0.85, 0);
      spout.rotation.z = Math.PI / 2.6;
      break;
    }
    case "cups": {
      const cup = new THREE.MeshStandardMaterial({ color: "#f7f5f1", roughness: 0.22, side: THREE.DoubleSide });
      add(new THREE.Mesh(lathe(THREE, [[0, 0], [0.6, 0], [0.66, 0.05], [0.86, 0.55], [0.98, 1], [0.92, 1], [0.8, 0.56], [0.58, 0.12], [0, 0.12]], R, h), cup));
      const coffee = add(new THREE.Mesh(new THREE.CircleGeometry(R * 0.86, 32), new THREE.MeshStandardMaterial({ color: "#4a2a18", roughness: 0.35 })));
      coffee.rotation.x = -Math.PI / 2;
      coffee.position.y = h * 0.8;
      const ring = add(new THREE.Mesh(new THREE.TorusGeometry(R * 0.32, R * 0.075, 12, 28), ceramic));
      ring.position.set(R * 1.02, h * 0.58, 0);
      // a saucer under small cups
      if (h < 100) {
        const s = add(new THREE.Mesh(lathe(THREE, [[0, 0], [1.2, 0], [1.45, 0.07], [1.42, 0.09], [1.15, 0.04], [0, 0.05]], R, h), ceramic));
        s.position.y = -0.5;
      }
      break;
    }
    case "tamper": {
      add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, h * 0.2, 48), steel)).position.y = h * 0.1;
      add(new THREE.Mesh(lathe(THREE, [[0, 0.2], [0.32, 0.2], [0.24, 0.36], [0.3, 0.62], [0.55, 0.86], [0.5, 0.96], [0.3, 1], [0, 1]], R, h), wood));
      break;
    }
    case "beans": {
      const jar = add(new THREE.Mesh(lathe(THREE, [[0, 0], [0.96, 0], [1, 0.04], [1, 0.84], [0.9, 0.88], [0.9, 0.9]], R, h), glass));
      jar.castShadow = false;
      const bean = new THREE.MeshStandardMaterial({ color: "#5a3420", roughness: 0.7 });
      add(new THREE.Mesh(new THREE.CylinderGeometry(R * 0.92, R * 0.92, h * 0.6, 36), bean)).position.y = h * 0.31;
      const r = rnd(Math.round(d * h));
      for (let k = 0; k < 26; k++) {
        const b = add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.11, 10, 8), bean));
        const a = r() * Math.PI * 2;
        const rr = Math.sqrt(r()) * R * 0.78;
        b.scale.set(1, 0.6, 0.75);
        b.position.set(Math.cos(a) * rr, h * 0.61 + r() * R * 0.06, Math.sin(a) * rr);
        b.rotation.set(r() * 3, r() * 3, r() * 3);
      }
      add(new THREE.Mesh(new THREE.CylinderGeometry(R * 0.94, R * 0.94, h * 0.12, 40), wood)).position.y = h * 0.94;
      break;
    }
    case "capsules": {
      const cols = ["#b8862b", "#7a1f2c", "#1d3a6b", "#2c2c2c", "#a6a6a6", "#3f6b3a"];
      const cap = 37;
      const n = Math.max(1, Math.floor(d / (cap + 4)));
      const rows = Math.max(1, Math.floor(h / 30));
      const holder = add(new THREE.Mesh(new THREE.BoxGeometry(d, h * 0.06, d * 0.6), black));
      holder.position.y = h * 0.03;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < rows; j++) {
          const c = add(new THREE.Mesh(lathe(THREE, [[0, 0], [1, 0], [1, 0.08], [0.72, 0.85], [0.35, 1], [0, 1]], cap / 2, 28, 24), new THREE.MeshStandardMaterial({ color: cols[(i * 3 + j) % cols.length], metalness: 0.75, roughness: 0.3 })));
          c.position.set(-d / 2 + (cap + 4) * (i + 0.5) + (d - n * (cap + 4)) / 2, h * 0.06 + j * 29, 0);
        }
      break;
    }
    case "filters": {
      const paper = new THREE.MeshStandardMaterial({ color: "#f3ead8", roughness: 0.95, side: THREE.DoubleSide });
      for (let k = 0; k < 3; k++) {
        const f = add(new THREE.Mesh(lathe(THREE, [[0.06, 0], [1, 1]], R, h, 36), paper));
        f.scale.z = 0.3;
        f.position.set(0, k * 2.2, -k * 2);
      }
      break;
    }
    case "syrup": {
      const amber = new THREE.MeshPhysicalMaterial({ color: "#a8541a", roughness: 0.08, transmission: 0.55, thickness: 6, transparent: true, opacity: 0.92 });
      add(new THREE.Mesh(lathe(THREE, [[0, 0], [0.95, 0], [1, 0.03], [1, 0.62], [0.9, 0.72], [0.36, 0.82], [0.34, 0.92], [0, 0.92]], R, h), amber));
      add(new THREE.Mesh(new THREE.CylinderGeometry(R * 0.38, R * 0.38, h * 0.09, 24), black)).position.y = h * 0.955;
      add(new THREE.Mesh(new THREE.CylinderGeometry(R * 1.01, R * 1.01, h * 0.22, 40, 1, true), new THREE.MeshStandardMaterial({ color: "#f3e9d2", roughness: 0.8 }))).position.y = h * 0.34;
      break;
    }
    case "jug": {
      const jug = add(new THREE.Mesh(lathe(THREE, [[0, 0], [0.84, 0], [0.9, 0.03], [1, 0.42], [0.9, 0.86], [0.94, 1], [0.9, 1], [0.86, 0.86], [0.95, 0.42], [0.85, 0.05], [0, 0.05]], R, h), steel));
      (jug.material as T.MeshStandardMaterial).side = THREE.DoubleSide;
      const spout = add(new THREE.Mesh(new THREE.ConeGeometry(R * 0.22, R * 0.5, 16, 1, true), steel));
      spout.position.set(-R * 0.98, h * 0.92, 0);
      spout.rotation.z = Math.PI / 2.3;
      add(handle(THREE, new THREE.Vector3(R * 0.9, 0, 0), R * 0.55, h * 0.22, h * 0.86, R * 0.07, steel));
      break;
    }
    case "spoons": {
      const pot = add(new THREE.Mesh(lathe(THREE, [[0, 0], [0.92, 0], [1, 0.05], [1, 0.55], [0.92, 0.55], [0.92, 0.08], [0, 0.08]], R, h), new THREE.MeshStandardMaterial({ color: "#e9e3d8", roughness: 0.35, side: THREE.DoubleSide })));
      pot.castShadow = true;
      const r = rnd(5);
      [-0.38, 0.05, 0.42].forEach((x, k) => {
        const s = new THREE.Group();
        const stem = new THREE.Mesh(new THREE.BoxGeometry(R * 0.14, h * 0.82, 2.2), steel);
        stem.position.y = h * 0.41;
        const bowl = new THREE.Mesh(new THREE.SphereGeometry(R * 0.26, 18, 12), steel);
        bowl.scale.set(1, 1.35, 0.4);
        bowl.position.y = h * 0.86;
        s.add(stem, bowl);
        s.position.set(x * R, h * 0.05, (k - 1) * R * 0.25);
        s.rotation.z = (r() - 0.5) * 0.35;
        s.traverse((m) => ((m as T.Mesh).castShadow = true));
        g.add(s);
      });
      break;
    }
    case "knockbox": {
      const rubber = new THREE.MeshStandardMaterial({ color: "#26272b", roughness: 0.85, side: THREE.DoubleSide });
      add(new THREE.Mesh(lathe(THREE, [[0, 0], [0.92, 0], [1, 0.08], [1, 0.95], [0.95, 1], [0.86, 0.95], [0.86, 0.15], [0, 0.15]], R, h, 48), rubber));
      const bar = add(new THREE.Mesh(new THREE.CylinderGeometry(R * 0.08, R * 0.08, d * 0.9, 16), rubber));
      bar.rotation.z = Math.PI / 2;
      bar.position.y = h * 0.86;
      break;
    }
    case "aeropress": {
      const smoke = new THREE.MeshPhysicalMaterial({ color: "#9aa0a6", roughness: 0.15, transmission: 0.6, thickness: 3, transparent: true, opacity: 0.75 });
      add(new THREE.Mesh(lathe(THREE, [[0, 0], [1, 0], [1, 0.03], [0.62, 0.06], [0.6, 0.58], [0.7, 0.6], [0, 0.6]], R, h), smoke));
      add(new THREE.Mesh(new THREE.CylinderGeometry(R * 0.54, R * 0.54, h * 0.38, 36), new THREE.MeshStandardMaterial({ color: "#3a3d42", roughness: 0.5 }))).position.y = h * 0.78;
      add(new THREE.Mesh(new THREE.CylinderGeometry(R * 0.66, R * 0.66, h * 0.03, 36), new THREE.MeshStandardMaterial({ color: "#3a3d42", roughness: 0.5 }))).position.y = h * 0.985;
      break;
    }
    default: {
      add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, h, 32), ceramic)).position.y = h / 2;
    }
  }
  return g;
}

function dashedBox(THREE: typeof T, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: string, top: boolean) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color });
  const t = 2.4;
  const edge = (a: T.Vector3, b: T.Vector3) => {
    const len = a.distanceTo(b);
    const dir = b.clone().sub(a).normalize();
    const dash = 16;
    const gap = 10;
    for (let s0 = 0; s0 < len; s0 += dash + gap) {
      const l = Math.min(dash, len - s0);
      const m = new THREE.Mesh(new THREE.BoxGeometry(t, l, t), mat);
      m.position.copy(a).addScaledVector(dir, s0 + l / 2);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      g.add(m);
    }
  };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const ring = (y: number) => {
    edge(V(x0, y, z0), V(x1, y, z0));
    edge(V(x1, y, z0), V(x1, y, z1));
    edge(V(x1, y, z1), V(x0, y, z1));
    edge(V(x0, y, z1), V(x0, y, z0));
  };
  ring(y0 + 1.5);
  if (top) {
    ring(y1);
    [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].forEach(([x, z]) => edge(V(x, y0, z), V(x, y1, z)));
  }
  return g;
}

// A lifelike stand-in for each kind of machine, at its real size.
function machineMesh(k: Kit, m: NonNullable<Machine>) {
  const { THREE, RoundedBox } = k;
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: m.body || "#2b2d31", roughness: m.body === "#c9ccd1" ? 0.3 : 0.45, metalness: m.body === "#c9ccd1" ? 0.8 : 0.15 });
  const dark = new THREE.MeshStandardMaterial({ color: "#1c1d20", roughness: 0.5 });
  const metal = new THREE.MeshStandardMaterial({ color: "#c4c7cc", roughness: 0.28, metalness: 0.9 });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.05, transmission: 0.9, thickness: 2, transparent: true, opacity: 0.5 });
  const glow = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#9fd8ff", emissiveIntensity: 0.6 });
  const add = (geo: T.BufferGeometry, mat: T.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  };
  const rb = (w: number, h: number, d: number, r = 6) => new RoundedBox(w, h, d, 4, Math.min(r, w / 3, h / 3, d / 3));
  const { w, h, d } = m;
  switch (m.kind) {
    case "pod": {
      // Back body full height, head over the cup, drip tray in front.
      add(rb(w, h, d * 0.62, 10), body, 0, h / 2, d * 0.31);
      add(rb(w, h * 0.3, d, 10), body, 0, h * 0.85, d / 2);
      add(rb(w * 0.86, h * 0.05, d * 0.42, 3), dark, 0, h * 0.04, d * 0.79);
      add(new THREE.CylinderGeometry(w * 0.06, w * 0.06, 3, 20), glow, 0, h * 1.0, d * 0.75);
      break;
    }
    case "espresso": {
      add(rb(w, h, d * 0.92, 8), body, 0, h / 2, d * 0.46);
      add(rb(w * 0.9, h * 0.05, d * 0.25, 3), dark, 0, h * 0.04, d * 0.86);
      // group head and portafilter with its handle
      add(new THREE.CylinderGeometry(w * 0.13, w * 0.13, h * 0.08, 32), metal, 0, h * 0.6, d * 0.95);
      const handle = add(new THREE.CylinderGeometry(9, 11, d * 0.38, 16), dark, w * 0.08, h * 0.56, d * 1.1);
      handle.rotation.x = Math.PI / 2.3;
      add(new THREE.CylinderGeometry(4, 4, h * 0.22, 10), metal, w * 0.38, h * 0.42, d * 0.95);
      if (w > 300) {
        // bean hopper on top
        add(new THREE.CylinderGeometry(w * 0.16, w * 0.11, h * 0.2, 32), glass, -w * 0.25, h * 1.1, d * 0.4);
        add(new THREE.CylinderGeometry(w * 0.17, w * 0.17, 6, 32), dark, -w * 0.25, h * 1.21, d * 0.4);
      }
      add(new THREE.CylinderGeometry(w * 0.07, w * 0.07, 3, 24), glow, w * 0.2, h * 0.82, d * 0.93).rotation.x = Math.PI / 2;
      break;
    }
    case "auto": {
      add(rb(w, h, d, 14), body, 0, h / 2, d / 2);
      // recessed cup bay and tray
      add(rb(w * 0.56, h * 0.42, 12, 4), dark, 0, h * 0.3, d - 2);
      add(rb(w * 0.9, h * 0.04, d * 0.16, 3), metal, 0, h * 0.04, d * 0.94);
      add(rb(w * 0.5, h * 0.1, 6, 3), glow, 0, h * 0.78, d + 1);
      break;
    }
    case "filter": {
      // base with hotplate, water tank at the back, arm and filter cone, glass jug
      add(rb(w, h * 0.06, d, 6), body, 0, h * 0.03, d / 2);
      add(rb(w * 0.42, h * 0.85, d * 0.42, 6), body, w * 0.29, h * 0.43, d * 0.21);
      add(rb(w * 0.4, h * 0.55, d * 0.4, 6), glass, -w * 0.2, h * 0.62, d * 0.21);
      add(rb(w * 0.5, h * 0.06, d * 0.3, 4), body, -w * 0.05, h * 0.9, d * 0.55);
      add(new THREE.ConeGeometry(w * 0.15, h * 0.18, 32, 1, true), dark, -w * 0.12, h * 0.75, d * 0.6).rotation.x = Math.PI;
      add(new THREE.CylinderGeometry(w * 0.15, w * 0.17, h * 0.38, 32, 1, true), glass, -w * 0.12, h * 0.26, d * 0.6);
      break;
    }
    case "pour": {
      add(rb(w, h * 0.06, d, 4), body, 0, h * 0.03, d / 2);
      add(rb(w, h, d * 0.5, 8), body, 0, h / 2, d * 0.25);
      add(rb(w, h * 0.26, d, 8), body, 0, h * 0.87, d / 2);
      add(new THREE.CylinderGeometry(w * 0.32, w * 0.32, 3, 40), metal, 0, h * 0.062, d * 0.7);
      const ring = add(new THREE.TorusGeometry(w * 0.12, 2.4, 10, 40), glow, 0, h * 0.87, d + 1);
      ring.castShadow = false;
      break;
    }
    default:
      add(rb(w, h, d, 10), body, 0, h / 2, d / 2);
      add(rb(w * 0.5, h * 0.3, 10, 4), dark, 0, h * 0.25, d);
  }
  return g;
}

function label(k: Kit, text: string, cls: string, x: number, y: number, z: number) {
  const el = document.createElement("div");
  el.className = "tLabel " + cls;
  el.textContent = text;
  const o = new k.CSS2DObject(el);
  o.position.set(x, y, z);
  return o;
}

function buildWorld(k: Kit, p: Props) {
  const { THREE, RoundedBox } = k;
  const { model, space, machine, color, showItems, focus } = p;
  const world = k.world;
  world.traverse((o) => {
    const m = o as T.Mesh;
    if (m.geometry) m.geometry.dispose();
    if ((o as unknown as { isCSS2DObject?: boolean }).isCSS2DObject) (o as unknown as { element: HTMLElement }).element.remove();
  });
  world.clear();
  k.anims = [];

  // Frame: the wall is z = 0, things come forward (+z), the space starts at its left edge.
  const W = model ? model.W : 0;
  const D = model ? model.D : 0;
  const openTop = space.h <= 0;
  const top = model ? (showItems ? model.top : model.H) : 0;
  const orgX = machine && machine.w ? machine.w + 10 : 0;
  const left = -space.w / 2;
  const X = (x: number) => left + orgX + x;
  const Z = (y: number) => y + 0.5;
  const bad = model ? !model.fitsSpace : false;

  // Kitchen corner
  const spanW = Math.max(space.w, orgX + W) * 2.2 + 300;
  const deep = Math.max(space.d, D) * 2.4 + 200;
  const wallH = Math.max(openTop ? 0 : space.h + 260, top * 1.8, machine ? machine.h + 160 : 0, 520);
  k.tex.tiles = k.tex.tiles || tilesTexture(THREE);
  k.tex.speck = k.tex.speck || speckleTexture(THREE);
  const tiles = k.tex.tiles.clone();
  tiles.needsUpdate = true;
  tiles.repeat.set(spanW / 120, wallH / 120);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(spanW, wallH), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.35 }));
  wall.position.set(0, wallH / 2, 0);
  wall.receiveShadow = true;
  world.add(wall);
  const speck = k.tex.speck.clone();
  speck.needsUpdate = true;
  speck.repeat.set(spanW / 260, deep / 260);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(spanW, 30, deep), new THREE.MeshStandardMaterial({ map: speck, roughness: 0.6 }));
  counter.position.set(0, -15, deep / 2);
  counter.receiveShadow = true;
  world.add(counter);

  // Your space: a dashed box, and the cabinet above it when there is one
  const spaceTop = openTop ? 0 : space.h;
  world.add(dashedBox(THREE, left, left + space.w, 0, spaceTop, 0, space.d, bad ? "#f0447a" : "#2743e0", !openTop));
  if (!openTop) {
    const cab = new THREE.Mesh(
      new RoundedBox(space.w + 60, 300, space.d, 3, 6),
      new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.6, transparent: true, opacity: focus === "space" ? 0.5 : 0.28, depthWrite: false }),
    );
    cab.position.set(left + space.w / 2, space.h + 150, space.d / 2);
    world.add(cab);
  }
  if (focus === "space") {
    world.add(label(k, `${space.w} mm`, "tW", left + space.w / 2, 4, space.d + 24));
    world.add(label(k, `${space.d} mm`, "tD", left - 20, 4, space.d / 2));
    world.add(label(k, openTop ? "Open above" : `${space.h} mm`, "tH", left + space.w, openTop ? 30 : space.h / 2, space.d));
  }

  // The machine that is already there
  if (machine) {
    const m = machineMesh(k, machine);
    m.position.set(left + machine.w / 2, 0, 0);
    world.add(m);
    world.add(label(k, machine.label, "tM", left + machine.w / 2, Math.min(machine.h, (spaceTop || machine.h) - 10) + 18, machine.d * 0.6));
  }

  // The organizer, in the chosen filament colour
  if (model) {
    const pla = new THREE.MeshStandardMaterial({ color: color.top, roughness: 0.48, metalness: 0 });
    model.boxes.forEach((b) => {
      const w = b.x1 - b.x0;
      const dp = b.y1 - b.y0;
      const hh = b.z1 - b.z0;
      const inBox = model.placed.filter((q) => Math.abs(q.surf - b.z1) < 0.6 && q.y >= b.y0 && q.y <= b.y1);
      if (b.wells && b.wells.length) {
        const sink = Math.max(b.z0 + 2, Math.min(b.z1 - 3, ...inBox.map((q) => q.z)));
        const base = new THREE.Mesh(new RoundedBox(w, sink - b.z0, dp, 3, Math.min(2.5, (sink - b.z0) / 2.2)), pla);
        base.position.set(X(b.x0 + w / 2), (b.z0 + sink) / 2, Z(b.y0 + dp / 2));
        const shape = new THREE.Shape();
        const e = 1;
        // shape space: (x, -z), extruded upwards after rotateX(-90deg)
        shape.moveTo(X(b.x0) + e, -Z(b.y0) - e);
        shape.lineTo(X(b.x1) - e, -Z(b.y0) - e);
        shape.lineTo(X(b.x1) - e, -Z(b.y1) + e);
        shape.lineTo(X(b.x0) + e, -Z(b.y1) + e);
        shape.closePath();
        b.wells.forEach((wl) => {
          const hole = new THREE.Path();
          hole.absarc(X(wl.x), -Z(wl.y), wl.r, 0, Math.PI * 2, true);
          shape.holes.push(hole);
        });
        const geo = new THREE.ExtrudeGeometry(shape, { depth: b.z1 - sink - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelSegments: 2, curveSegments: 40 });
        geo.rotateX(-Math.PI / 2);
        geo.translate(0, sink + e, 0);
        const topPart = new THREE.Mesh(geo, pla);
        [base, topPart].forEach((m) => {
          m.castShadow = m.receiveShadow = true;
          world.add(m);
        });
      } else {
        const m = new THREE.Mesh(new RoundedBox(w, hh, dp, 3, Math.min(2, Math.min(w, hh, dp) / 2.2)), pla);
        m.position.set(X(b.x0 + w / 2), b.z0 + hh / 2, Z(b.y0 + dp / 2));
        m.castShadow = m.receiveShadow = true;
        world.add(m);
      }
    });

    const now = performance.now();
    const seen = new Set<string>();
    if (showItems) {
      const count: Record<string, number> = {};
      model.placed.forEach((q) => {
        const n = (count[q.item.id] = (count[q.item.id] || 0) + 1);
        const id = q.item.id + n;
        seen.add(id);
        const o = buildObject(THREE, q);
        o.position.set(X(q.x + q.item.d / 2), q.z, Z(q.y));
        world.add(o);
        if (!k.still && k.shown.size && !k.shown.has(id)) {
          o.scale.setScalar(0.01);
          k.anims.push({ obj: o, y: q.z, t0: now });
        }
      });
    }
    k.shown = seen;
  }

  // Light and camera: frame the space on step 1, the organizer after that
  const frameSpace = focus === "space" || !model;
  const bx0 = frameSpace ? left : X(0);
  const bx1 = frameSpace ? Math.max(left + space.w, X(W)) : X(W);
  const by1 = frameSpace ? Math.max(openTop ? 0 : space.h + 40, top, machine ? Math.min(machine.h, openTop ? machine.h : space.h) : 0, 200) : Math.max(top, 60);
  const bz1 = frameSpace ? Math.max(space.d, D) : D;
  const c = new THREE.Vector3((bx0 + bx1) / 2, by1 * 0.42, bz1 / 2);
  const rad = Math.sqrt((bx1 - bx0) ** 2 + by1 ** 2 + bz1 ** 2) / 2;
  const sc = k.key.shadow.camera;
  sc.left = sc.bottom = -rad * 1.8;
  sc.right = sc.top = rad * 1.8;
  sc.near = 10;
  sc.far = rad * 10;
  sc.updateProjectionMatrix();
  k.key.position.set(c.x - rad * 1.2, rad * 2.8, c.z + rad * 2.4);
  k.key.target.position.copy(c);

  const goal = () => {
    const cam = k.camera;
    const vf = (cam.fov * Math.PI) / 180;
    const hf = 2 * Math.atan(Math.tan(vf / 2) * cam.aspect);
    const dist = (rad / Math.sin(Math.min(vf, hf) / 2)) * (frameSpace ? 0.92 : 1.12);
    const dir = new THREE.Vector3(0.55, 0.5, 1).normalize();
    k.controls.minDistance = rad * 0.9;
    k.controls.maxDistance = dist * 2.2;
    cam.near = 5;
    cam.far = dist * 12;
    cam.updateProjectionMatrix();
    return [c.clone().addScaledVector(dir, dist), c.clone()] as [T.Vector3, T.Vector3];
  };
  k.home = () => {
    const [pos, tgt] = goal();
    if (k.still) {
      k.camera.position.copy(pos);
      k.controls.target.copy(tgt);
      k.controls.update();
    } else k.tween = { t0: performance.now(), from: [k.camera.position.clone(), k.controls.target.clone()], to: [pos, tgt] };
    k.dirty = true;
  };
  // Move the camera only when the view changes a lot, so dragging a size slider keeps your angle.
  const last = k.view;
  if (!last) {
    const [pos, tgt] = goal();
    k.camera.position.copy(pos);
    k.controls.target.copy(tgt);
    k.controls.update();
  } else if (last.focus !== focus || Math.abs(rad - last.rad) / last.rad > 0.3) k.home();
  else goal();
  k.view = { focus, rad };
}

export default function ThreeView(props: Props) {
  const { name, fallback } = props;
  const latest = useRef(props);
  latest.current = props;
  // Rebuild only when something that shows changes (not on every keystroke elsewhere).
  const sig = JSON.stringify([props.model && [props.model.boxes, props.model.placed.map((q) => [q.item.id, q.item.d, q.item.h, q.x, q.y, q.z, q.surf]), props.model.fitsSpace], props.space, props.machine, props.color.top, props.showItems, props.focus]);
  const box = useRef<HTMLDivElement>(null);
  const kit = useRef<Kit | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState<"" | "webgl" | "error">("");

  useEffect(() => {
    let stop = false;
    let raf = 0;
    let ro: ResizeObserver | null = null;
    (async () => {
      try {
        const probe = document.createElement("canvas");
        if (!probe.getContext("webgl2") && !probe.getContext("webgl")) {
          setFailed("webgl");
          return;
        }
        const THREE = await import("three");
        const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
        const { RoundedBoxGeometry } = await import("three/examples/jsm/geometries/RoundedBoxGeometry.js");
        const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
        const { CSS2DRenderer, CSS2DObject } = await import("three/examples/jsm/renderers/CSS2DRenderer.js");
        if (stop || !box.current) return;
        const el = box.current;
        const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.NeutralToneMapping;
        renderer.toneMappingExposure = 1;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        el.appendChild(renderer.domElement);
        const labels = new CSS2DRenderer();
        labels.domElement.className = "threeLabels";
        el.appendChild(labels.domElement);
        renderer.domElement.setAttribute("aria-label", `3D view of ${name}. Drag to turn it.`);
        renderer.domElement.setAttribute("role", "img");

        const scene = new THREE.Scene();
        scene.background = new THREE.Color("#dfe6f2");
        const pm = new THREE.PMREMGenerator(renderer);
        scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environmentIntensity = 0.55;
        scene.add(new THREE.HemisphereLight("#ffffff", "#d9cbb8", 0.9));
        const key = new THREE.DirectionalLight("#fff4e6", 2.2);
        key.castShadow = true;
        key.shadow.mapSize.set(2048, 2048);
        key.shadow.bias = -0.0004;
        key.shadow.normalBias = 0.6;
        key.shadow.radius = 4;
        scene.add(key, key.target);
        const fill = new THREE.DirectionalLight("#dfe8ff", 0.5);
        fill.position.set(600, 300, 400);
        scene.add(fill);

        const camera = new THREE.PerspectiveCamera(32, 1, 5, 10000);
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;
        controls.enablePan = false;
        controls.minPolarAngle = 0.15;
        controls.maxPolarAngle = Math.PI / 2 - 0.06;
        controls.minAzimuthAngle = -1.25;
        controls.maxAzimuthAngle = 1.25;

        const world = new THREE.Group();
        scene.add(world);
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const k: Kit = { THREE, renderer, scene, camera, controls, RoundedBox: RoundedBoxGeometry, CSS2DObject, labels, world, key, dirty: true, home: () => {}, tex: {}, shown: new Set(), anims: [], still };
        kit.current = k;

        const size = () => {
          const w = el.clientWidth || 600;
          const h = Math.round(Math.min(Math.max(w * 0.78, 320), 560));
          renderer.setSize(w, h);
          labels.setSize(w, h);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          k.dirty = true;
        };
        size();
        ro = new ResizeObserver(size);
        ro.observe(el);
        controls.addEventListener("change", () => (k.dirty = true));
        const loop = () => {
          raf = requestAnimationFrame(loop);
          const now = performance.now();
          if (k.tween) {
            const t = Math.min(1, (now - k.tween.t0) / 700);
            const e = 1 - Math.pow(1 - t, 3);
            camera.position.lerpVectors(k.tween.from[0], k.tween.to[0], e);
            controls.target.lerpVectors(k.tween.from[1], k.tween.to[1], e);
            if (t >= 1) k.tween = undefined;
            k.dirty = true;
          }
          if (k.anims.length) {
            k.anims = k.anims.filter((a) => {
              const t = Math.min(1, (now - a.t0) / 520);
              const c1 = 1.70158;
              const back = 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
              a.obj.scale.setScalar(Math.max(0.01, back));
              a.obj.position.y = a.y + (1 - t) * (1 - t) * 90;
              return t < 1;
            });
            k.dirty = true;
          }
          controls.update();
          if (k.dirty) {
            k.dirty = false;
            renderer.render(scene, camera);
            labels.render(scene, camera);
          }
        };
        loop();
        setReady(true);
      } catch (e) {
        console.error("3D view", e);
        if (!stop) setFailed("error");
      }
    })();
    return () => {
      stop = true;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      const k = kit.current;
      if (k) {
        k.controls.dispose();
        k.world.traverse((o) => (o as T.Mesh).geometry?.dispose());
        k.renderer.dispose();
        k.renderer.domElement.remove();
        k.labels.domElement.remove();
      }
      kit.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const k = kit.current;
    if (!ready || !k) return;
    buildWorld(k, latest.current);
    k.dirty = true;
  }, [ready, sig]);

  if (failed)
    return (
      <>
        {fallback}
        <p className="threeOff">
          {failed === "webgl"
            ? "This browser can't show the real 3D view (WebGL is off), so here is the drawn view."
            : "The real 3D view didn't load, so here is the drawn view."}
        </p>
      </>
    );

  return (
    <>
    <div className="three">
      <div ref={box} className="threeCanvas" />
      {!ready && <p className="threeWait">Loading the 3D view…</p>}
      {ready && (
        <button type="button" className="threeHome" onClick={() => kit.current?.home()}>
          Reset view
        </button>
      )}
    </div>
    <p className="stageNote">Real 3D view to scale. Drag to turn it, pinch or scroll to zoom.</p>
    </>
  );
}
