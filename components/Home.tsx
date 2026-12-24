"use client";
import { DESIGNS } from "@/lib/designs";
import { OBJECTS } from "@/lib/objects";

const ROOMS = [
  { id: "coffee", name: "Coffee", live: true, art: "M20 54L24 38H40L44 54ZM22 36L26 24H38L42 36ZM30 24V18H34V24M42 28H48V36H43" },
  { id: "desk", name: "Desk", art: "M18 54V34H34V54ZM22 34L20 16M27 34V14M31 34L34 18M38 54V42H48V54" },
  { id: "bath", name: "Bathroom", art: "M22 54V30H34V54ZM26 30V14H30V30M40 54V36H48V54M42 36V30H46V36" },
  { id: "spices", name: "Spices", art: "M16 54V36H26V54ZM16 36V32H26V36M30 54V30H40V54ZM30 30V26H40V30M44 54V38H52V54ZM44 38V34H52V38" },
  { id: "entry", name: "Entryway", art: "M18 22H48M24 22V34M24 34a4 4 0 1 0 0.1 0M36 22V40M36 40a5 5 0 1 0 0.1 0" },
  { id: "perfume", name: "Perfume", art: "M22 54V36H36V54ZM26 36V30H32V36M27 30V26H31V30M40 54V40H50V54ZM43 40V36H47V40" },
];

export default function Home({ go }: { go: (v: string) => void }) {
  return (
    <>
      <section className="hero">
        <div className="heroText">
          <h1>An organizer that fits your things, and your space.</h1>
          <p className="lead">
            Measure the spot, tap what you own, and see a 3D-printable organizer grow to fit. Then find the {DESIGNS.length} designs other makers already shared.
          </p>
          <div className="actions">
            <button type="button" className="primary big" onClick={() => go("make")}>
              Start with my coffee station →
            </button>
            <button type="button" className="ghost" onClick={() => go("designs")}>
              Browse designs
            </button>
          </div>
          <ul className="facts">
            <li>
              <b>{OBJECTS.length}</b> coffee things with standard sizes
            </li>
            <li>
              <b>{DESIGNS.length}</b> real designs, credited
            </li>
            <li>
              <b>5</b> shapes, checked against your space
            </li>
          </ul>
        </div>
        <div className="house" aria-label="Pick a room">
          <svg viewBox="0 0 360 120" className="roof" aria-hidden="true">
            <path d="M14 116L180 10L346 116Z" fill="var(--blue)" stroke="var(--ink)" strokeWidth="5" strokeLinejoin="round" />
            <rect x="250" y="30" width="34" height="50" fill="var(--pink)" stroke="var(--ink)" strokeWidth="5" />
          </svg>
          <div className="rooms">
            {ROOMS.map((r) => (
              <button key={r.id} type="button" className={r.live ? "room live" : "room"} disabled={!r.live} onClick={() => r.live && go("make")}>
                <svg viewBox="0 0 64 64" aria-hidden="true">
                  <path d={r.art} fill={r.live ? "#fff" : "none"} stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
                </svg>
                <b>{r.name}</b>
                <small>{r.live ? "Open" : "Soon"}</small>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="how">
        <h2>How it works</h2>
        <ol className="howSteps">
          <li>
            <HowArt k="space" />
            <b>Measure the spot</b>
            <span>Width, depth and the height under the cabinet. Or pick a preset.</span>
          </li>
          <li>
            <HowArt k="pick" />
            <b>Tap your things</b>
            <span>Moka pot, tamper, cups. Standard sizes are filled in.</span>
          </li>
          <li>
            <HowArt k="shape" />
            <b>See it fit</b>
            <span>One row, steps or shelves. It tells you what fits and why.</span>
          </li>
          <li>
            <HowArt k="print" />
            <b>Print it</b>
            <span>Or pick a ready-made design. If the print fails, Print Doctor helps.</span>
          </li>
        </ol>
      </section>

      <section className="doctorBand">
        <div>
          <h2>Print went wrong?</h2>
          <p>Tap the drawing that looks like your print. Get one fix at a time.</p>
        </div>
        <button type="button" className="ghost onDark" onClick={() => go("doctor")}>
          Open Print Doctor
        </button>
      </section>
    </>
  );
}

function HowArt({ k }: { k: string }) {
  const p: Record<string, string> = {
    space: "M8 8H56M8 56H56M14 14V50M50 14V50M14 32H50M18 28L14 32L18 36M46 28L50 32L46 36",
    pick: "M14 52L18 34H34L38 52ZM16 32L20 22H32L36 32ZM44 52V30H54V52M24 22V16H28V22",
    shape: "M8 54H56M12 54V40H52V54M12 40V26H52V40M20 26V16H28V26M36 26V20H44V26",
    print: "M10 10H54V18H10ZM28 18V26H36V18M30 26L32 32L34 26M14 54H50V46H14Z",
  };
  return (
    <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
      <path d={p[k]} fill="none" stroke="var(--ink)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
