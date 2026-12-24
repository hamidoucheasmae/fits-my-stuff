// Coffee station objects with standard sizes, in millimetres.
// d = widest part (diameter or width), h = height.
// hand = extra width for a handle, as a share of d.
// Sizes marked est: true are estimates: tell people to measure.

export type SizePreset = { label: string; d: number; h: number; name: string };

export type ObjectType = {
  id: string;
  name: string;
  ask: string;
  sizes: SizePreset[];
  start: number;
  hand: number;
  heavy?: boolean;
  hot?: boolean;
  wet?: boolean;
  est?: boolean;
  // Drawing in a 100 x 100 box (handles may go past 100 on the right).
  art: [string, string][];
};

const INK = "var(--ink)";

export const OBJECTS: ObjectType[] = [
  {
    id: "moka",
    name: "Moka pot",
    ask: "How many cups does it make?",
    start: 2,
    hand: 0.34,
    heavy: true,
    hot: true,
    wet: true,
    sizes: [
      { label: "1", d: 70, h: 135, name: "1-cup moka pot" },
      { label: "2", d: 80, h: 145, name: "2-cup moka pot" },
      { label: "3", d: 90, h: 160, name: "3-cup moka pot" },
      { label: "4", d: 95, h: 180, name: "4-cup moka pot" },
      { label: "6", d: 110, h: 215, name: "6-cup moka pot" },
      { label: "9", d: 115, h: 250, name: "9-cup moka pot" },
    ],
    art: [
      ["M88 16H120Q134 16 132 28L124 58H111L119 31Q119 27 115 27H90Z", INK],
      ["M16 53L6 25L-2 15H98L84 53ZM2 15L42 7V0H58V7L96 15Z", "#FFFFFF"],
      ["M0 100L14 59H86L100 100Z", "#DDE3FF"],
      ["M12 51H88V60H12Z", INK],
    ],
  },
  {
    id: "tamper",
    name: "Tamper",
    ask: "How wide is your tamper?",
    start: 2,
    hand: 0,
    sizes: [
      { label: "51 mm", d: 51, h: 90, name: "51 mm tamper" },
      { label: "54 mm", d: 54, h: 90, name: "54 mm tamper" },
      { label: "58 mm", d: 58, h: 90, name: "58 mm tamper" },
    ],
    art: [
      ["M36 54H64V80H36Z", "#DDE3FF"],
      ["M0 76H100V100H0Z", "#DDE3FF"],
      ["M50 2C88 2 90 24 74 38Q64 46 64 58H36Q36 46 26 38C10 24 12 2 50 2Z", "#8A4B22"],
    ],
  },
  {
    id: "cups",
    name: "Cups",
    ask: "What kind of cups?",
    start: 1,
    hand: 0.3,
    est: true,
    sizes: [
      { label: "Espresso", d: 65, h: 90, name: "espresso cups" },
      { label: "Cappuccino", d: 90, h: 110, name: "cappuccino cups" },
      { label: "Mug", d: 85, h: 160, name: "mugs" },
    ],
    art: [
      ["M88 58H112Q128 58 128 73T110 88H86V80H108Q118 80 118 73T110 66H88Z", "#FFFFFF"],
      ["M6 52H94L86 100H14Z", "#FFFFFF"],
      ["M88 10H112Q128 10 128 25T110 40H86V32H108Q118 32 118 25T110 18H88Z", "#F0447A"],
      ["M6 4H94L86 50H14Z", "#F0447A"],
    ],
  },
  {
    id: "beans",
    name: "Beans",
    ask: "How big is the jar?",
    start: 1,
    hand: 0,
    est: true,
    sizes: [
      { label: "Small", d: 80, h: 120, name: "small bean jar" },
      { label: "Medium", d: 100, h: 150, name: "medium bean jar" },
      { label: "Large", d: 120, h: 180, name: "large bean jar" },
    ],
    art: [
      ["M4 16H96V100H4Z", "#FFFFFF"],
      ["M0 3H100V16H0Z", INK],
      ["M20 40H80V80H20Z", "#FFD23F"],
      ["M50 46C34 50 34 70 50 74C66 70 66 50 50 46Z", "#8A4B22"],
    ],
  },
  {
    id: "capsules",
    name: "Capsules",
    ask: "How many capsules?",
    start: 0,
    hand: 0,
    est: true,
    sizes: [
      { label: "About 20", d: 90, h: 150, name: "small capsule box" },
      { label: "About 40", d: 120, h: 170, name: "big capsule box" },
    ],
    art: [
      ["M8 2H92V100H8Z", "#FFFFFF"],
      ["M22 30L30 14H70L78 30ZM22 60L30 44H70L78 60ZM22 90L30 74H70L78 90Z", "#FFD23F"],
    ],
  },
  {
    id: "filters",
    name: "Filters",
    ask: "Which filter size?",
    start: 1,
    hand: 0,
    sizes: [
      { label: "01", d: 95, h: 95, name: "size 01 filter pack" },
      { label: "02", d: 115, h: 115, name: "size 02 filter pack" },
    ],
    art: [
      ["M0 14Q50 -10 100 14L62 100H38Z", "#FFFFFF"],
      ["M26 6L44 100M50 2V100M74 6L56 100", "none"],
    ],
  },
  {
    id: "syrup",
    name: "Syrup",
    ask: "Which bottle?",
    start: 0,
    hand: 0,
    sizes: [
      { label: "250 ml", d: 60, h: 190, name: "250 ml bottle" },
      { label: "750 ml", d: 80, h: 300, name: "750 ml bottle" },
    ],
    art: [
      ["M36 8H64V26Q94 36 94 52V100H6V52Q6 36 36 26Z", "#8A4B22"],
      ["M32 0H68V10H32Z", INK],
      ["M6 60H94V86H6Z", "#FFD23F"],
    ],
  },
  {
    id: "jug",
    name: "Milk jug",
    ask: "How much milk does it hold?",
    start: 2,
    hand: 0.28,
    sizes: [
      { label: "150 ml", d: 60, h: 60, name: "150 ml jug" },
      { label: "350 ml", d: 75, h: 93, name: "350 ml jug" },
      { label: "600 ml", d: 90, h: 110, name: "600 ml jug" },
      { label: "1 L", d: 105, h: 132, name: "1 L jug" },
    ],
    art: [
      ["M84 26H112Q126 26 126 42V60Q126 80 108 80H90V70H106Q114 70 114 60V44Q114 36 106 36H84Z", "#DDE3FF"],
      ["M-2 6H86L100 100H0L14 36Z", "#FFFFFF"],
    ],
  },
  {
    id: "spoons",
    name: "Spoons",
    ask: "How many spoons?",
    start: 0,
    hand: 0,
    est: true,
    sizes: [
      { label: "A few", d: 60, h: 150, name: "small spoon pot" },
      { label: "A lot", d: 85, h: 150, name: "big spoon pot" },
    ],
    art: [
      ["M20 28V100H29V28C41 20 39 1 24 1S8 20 20 28Z", "#FFFFFF"],
      ["M73 24V100H82V24C94 17 92 0 78 0S61 17 73 24Z", "#DDE3FF"],
      ["M46 38V100H55V38C67 30 65 11 50 11S34 30 46 38Z", "#FFD23F"],
    ],
  },
  {
    id: "knockbox",
    name: "Knock box",
    ask: "How big is it?",
    start: 0,
    hand: 0,
    heavy: true,
    est: true,
    sizes: [
      { label: "Small", d: 100, h: 90, name: "small knock box" },
      { label: "Large", d: 130, h: 110, name: "large knock box" },
    ],
    art: [
      ["M4 22H96V100H4Z", "#FFFFFF"],
      ["M30 54H70V70H30Z", "#8A4B22"],
      ["M0 30H100V40H0Z", INK],
    ],
  },
  {
    id: "aeropress",
    name: "AeroPress",
    ask: "Which AeroPress?",
    start: 0,
    hand: 0,
    est: true,
    sizes: [
      { label: "Original", d: 100, h: 240, name: "AeroPress Original" },
      { label: "Go", d: 95, h: 150, name: "AeroPress Go" },
    ],
    art: [
      ["M30 0H70V34H30Z", "#DDE3FF"],
      ["M22 30H78V100H22Z", "#FFFFFF"],
      ["M8 30H92V38H8Z", INK],
      ["M22 70H78V78H22Z", "#FF8A3D"],
    ],
  },
];

export const OBJ = Object.fromEntries(OBJECTS.map((o) => [o.id, o])) as Record<string, ObjectType>;

// Machines that already stand in the space and take some of its width.
// Sizes in mm (w = width, d = depth, h = height) from each maker's own page
// or spec sheet, checked Dec 2026. kind picks the 3D shape; body its colour.
export type MachineKind = "pour" | "pod" | "espresso" | "auto" | "filter" | "box";
export type Machine = { id: string; label: string; brand?: string; w: number; d: number; h: number; kind: MachineKind; body: string };
export const MACHINES: Machine[] = [
  { id: "none", label: "Nothing", w: 0, d: 0, h: 0, kind: "box", body: "#2b2d31" },
  { id: "xbloom", label: "xBloom Studio", brand: "xBloom", w: 170, d: 204, h: 426, kind: "pour", body: "#2b2d31" },
  { id: "vertuopop", label: "Vertuo Pop", brand: "Nespresso", w: 136, d: 426, h: 250, kind: "pod", body: "#4f9a88" },
  { id: "essenzamini", label: "Essenza Mini", brand: "Nespresso", w: 84, d: 330, h: 203, kind: "pod", body: "#b3262e" },
  { id: "geniosplus", label: "Genio S Plus", brand: "Dolce Gusto", w: 121, d: 276, h: 273, kind: "pod", body: "#1f2023" },
  { id: "dedica", label: "Dedica EC685", brand: "De'Longhi", w: 149, d: 330, h: 305, kind: "espresso", body: "#c9ccd1" },
  { id: "bambinoplus", label: "Bambino Plus", brand: "Breville / Sage", w: 196, d: 320, h: 300, kind: "espresso", body: "#c9ccd1" },
  { id: "baristaexpress", label: "Barista Express", brand: "Breville / Sage", w: 338, d: 313, h: 407, kind: "espresso", body: "#c9ccd1" },
  { id: "magnificas", label: "Magnifica S", brand: "De'Longhi", w: 239, d: 432, h: 351, kind: "auto", body: "#2b2d31" },
  { id: "philips2200", label: "Series 2200 LatteGo", brand: "Philips", w: 246, d: 433, h: 371, kind: "auto", body: "#1f2023" },
  { id: "moccamaster", label: "KBG Select", brand: "Moccamaster", w: 320, d: 170, h: 360, kind: "filter", body: "#c9ccd1" },
  { id: "custom", label: "Other machine", w: 200, d: 250, h: 350, kind: "box", body: "#2b2d31" },
];

export const PRINTERS = [
  { id: "mini", label: "A1 mini", x: 180, y: 180, z: 180 },
  { id: "ender", label: "Ender 3", x: 220, y: 220, z: 250 },
  { id: "bambu", label: "A1, P1S, X1C", x: 256, y: 256, z: 256 },
  { id: "big", label: "Large bed", x: 350, y: 350, z: 350 },
];

export const SPACE_PRESETS = [
  { id: "cabinet", label: "Under a cabinet", w: 600, d: 300, h: 450, note: "Counter to wall cabinet, about 45 cm in most kitchens" },
  { id: "shelf", label: "Open shelf", w: 800, d: 250, h: 350, note: "A shelf with another shelf above" },
  { id: "corner", label: "Counter corner", w: 400, d: 400, h: 0, note: "Nothing above, so height is free" },
  { id: "drawer", label: "Inside a drawer", w: 450, d: 450, h: 90, note: "Low: only flat things fit" },
];

export const COLORS = [
  { name: "Tangerine", top: "#FF8A3D", left: "#E06A1C", right: "#B9500F" },
  { name: "Blue", top: "#2743E0", left: "#1F36B8", right: "#1A2FA8" },
  { name: "Pink", top: "#F0447A", left: "#CC2D60", right: "#A81F4B" },
  { name: "Yellow", top: "#FFD23F", left: "#E5B520", right: "#C2960F" },
  { name: "Mint", top: "#8CC9AE", left: "#6AAE90", right: "#4F9174" },
  { name: "White", top: "#FFFFFF", left: "#DDE3FF", right: "#B9C2E6" },
];
