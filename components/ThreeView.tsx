"use client";
// A real 3D view you can turn: the organizer, the user's things and a little
// kitchen corner (tiled wall, speckled counter), all built from the same
// millimetres as the layout engine. three.js is loaded only on this step.

import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import type { Model, Placed } from "@/lib/layout";
import Iso from "./Iso";

type Color = { top: string; left: string; right: string };
type Props = { model: Model; color: Color; name: string; showItems: boolean };

type Kit = {
  THREE: typeof T;
  renderer: T.WebGLRenderer;
  scene: T.Scene;
  camera: T.PerspectiveCamera;
  controls: import("three/examples/jsm/controls/OrbitControls.js").OrbitControls;
  RoundedBox: typeof import("three/examples/jsm/geometries/RoundedBoxGeometry.js").RoundedBoxGeometry;
  world: T.Group;
  key: T.DirectionalLight;
  dirty: boolean;
  home: () => void;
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

function buildWorld(k: Kit, model: Model, color: Color, showItems: boolean) {
  const { THREE, RoundedBox } = k;
  const world = k.world;
  world.traverse((o) => {
    const m = o as T.Mesh;
    if (m.geometry) m.geometry.dispose();
  });
  world.clear();
  const { W, D } = model;
  const X = (x: number) => x - W / 2;
  const Z = (y: number) => y - D / 2;

  // Kitchen corner
  const span = Math.max(W * 2.6, 760);
  const deep = Math.max(D * 2.6, 480);
  const wallH = Math.max(model.top * 1.8, 420);
  const tiles = tilesTexture(THREE);
  tiles.repeat.set(span / 120, wallH / 120);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(span, wallH), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.35 }));
  wall.position.set(0, wallH / 2, -D / 2 - 1);
  wall.receiveShadow = true;
  world.add(wall);
  const speck = speckleTexture(THREE);
  speck.repeat.set(span / 260, deep / 260);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(span, 30, deep), new THREE.MeshStandardMaterial({ map: speck, roughness: 0.6 }));
  counter.position.set(0, -15, -D / 2 - 1 + deep / 2);
  counter.receiveShadow = true;
  world.add(counter);

  // The organizer, in the chosen filament colour
  const pla = new THREE.MeshStandardMaterial({ color: color.top, roughness: 0.48, metalness: 0 });
  model.boxes.forEach((b) => {
    const w = b.x1 - b.x0;
    const dp = b.y1 - b.y0;
    const hh = b.z1 - b.z0;
    const inBox = model.placed.filter((p) => Math.abs(p.surf - b.z1) < 0.6 && p.y >= b.y0 && p.y <= b.y1);
    if (b.wells && b.wells.length) {
      const sink = Math.max(b.z0 + 2, Math.min(b.z1 - 3, ...inBox.map((p) => p.z)));
      const base = new THREE.Mesh(new RoundedBox(w, sink - b.z0, dp, 3, Math.min(2.5, (sink - b.z0) / 2.2)), pla);
      base.position.set(X(b.x0 + w / 2), (b.z0 + sink) / 2, Z(b.y0 + dp / 2));
      const shape = new THREE.Shape();
      const e = 1;
      shape.moveTo(X(b.x0) + e, D / 2 - b.y0 - e);
      shape.lineTo(X(b.x1) - e, D / 2 - b.y0 - e);
      shape.lineTo(X(b.x1) - e, D / 2 - b.y1 + e);
      shape.lineTo(X(b.x0) + e, D / 2 - b.y1 + e);
      shape.closePath();
      b.wells.forEach((wl) => {
        const hole = new THREE.Path();
        hole.absarc(X(wl.x), D / 2 - wl.y, wl.r, 0, Math.PI * 2, true);
        shape.holes.push(hole);
      });
      const geo = new THREE.ExtrudeGeometry(shape, { depth: b.z1 - sink - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelSegments: 2, curveSegments: 40 });
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, sink + e, 0);
      const top = new THREE.Mesh(geo, pla);
      [base, top].forEach((m) => {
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

  if (showItems) {
    model.placed.forEach((p) => {
      const o = buildObject(THREE, p);
      o.position.set(X(p.x + p.item.d / 2), p.z, Z(p.y));
      world.add(o);
    });
  }

  // Light and camera framed on this organizer
  const top = showItems ? model.top : model.H;
  const rad = Math.sqrt(W * W + D * D + top * top) / 2;
  const sc = k.key.shadow.camera;
  sc.left = sc.bottom = -rad * 1.6;
  sc.right = sc.top = rad * 1.6;
  sc.near = 10;
  sc.far = rad * 8;
  sc.updateProjectionMatrix();
  k.key.position.set(-rad * 1.2, rad * 2.6, rad * 2.2);
  k.key.target.position.set(0, top * 0.3, 0);
  k.home = () => {
    const cam = k.camera;
    const dist = (rad / Math.sin(((cam.fov / 2) * Math.PI) / 180)) * 0.92;
    const dir = new THREE.Vector3(0.62, 0.5, 1).normalize();
    k.controls.target.set(0, top * 0.42, 0);
    cam.position.copy(k.controls.target).addScaledVector(dir, dist);
    k.controls.minDistance = rad * 1.1;
    k.controls.maxDistance = dist * 2;
    cam.near = 5;
    cam.far = dist * 10;
    cam.updateProjectionMatrix();
    k.controls.update();
    k.dirty = true;
  };
  k.home();
}

export default function ThreeView({ model, color, name, showItems }: Props) {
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
        const k: Kit = { THREE, renderer, scene, camera, controls, RoundedBox: RoundedBoxGeometry, world, key, dirty: true, home: () => {} };
        kit.current = k;

        const size = () => {
          const w = el.clientWidth || 600;
          const h = Math.round(Math.min(Math.max(w * 0.78, 320), 560));
          renderer.setSize(w, h);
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
          controls.update();
          if (k.dirty) {
            k.dirty = false;
            renderer.render(scene, camera);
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
      }
      kit.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const k = kit.current;
    if (!ready || !k) return;
    buildWorld(k, model, color, showItems);
    k.dirty = true;
  }, [ready, model, color, showItems]);

  if (failed)
    return (
      <>
        <Iso model={model} color={color} name={name} showItems={showItems} />
        <p className="threeOff">
          {failed === "webgl"
            ? "This browser can't show the real 3D view (WebGL is off), so here is the drawn one."
            : "The real 3D view didn't load, so here is the drawn one."}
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
