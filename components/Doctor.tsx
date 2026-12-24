"use client";
import { useState } from "react";

// Tap the drawing that looks like your failed print, get one fix at a time.
const PROBLEMS = [
  {
    id: "spaghetti",
    name: "A mess of strings",
    art: "M8 58H56M14 58C10 40 30 46 24 30S40 20 34 12M30 58C40 44 18 40 30 26S50 30 44 16M44 58C52 46 36 44 46 34",
    fixes: [
      "The print came off the bed. Clean the bed with dish soap and water, then dry it.",
      "Slow the first layer down to about 20 mm/s and print it a bit hotter.",
      "Add a brim of 5 mm in the slicer so the bottom grips better.",
    ],
  },
  {
    id: "warp",
    name: "Corners lift up",
    art: "M8 58H56M12 50Q12 36 22 36H42Q52 36 52 50M12 50L8 44M52 50L56 44",
    fixes: [
      "Raise the bed temperature by 5 °C (PLA likes about 60 °C).",
      "Turn off the part fan for the first 3 layers.",
      "Keep drafts away: close the window or use an enclosure.",
    ],
  },
  {
    id: "strings",
    name: "Thin hairs everywhere",
    art: "M8 58H56M14 58V26H24V58M40 58V26H50V58M24 32L40 30M24 38L40 40M24 44L40 43",
    fixes: [
      "Dry the filament: 4 hours at 50 °C in a dryer or the oven’s lowest setting.",
      "Lower the nozzle temperature by 5 °C.",
      "Turn retraction up a little in the slicer.",
    ],
  },
  {
    id: "shift",
    name: "Layers jumped sideways",
    art: "M8 58H56M16 58V40H40V58M24 40V22H48V40",
    fixes: [
      "Check that nothing blocks the print head, like a cable or the filament.",
      "Tighten the belts: they should twang like a low guitar string.",
      "Print a little slower: lower the outer wall speed.",
    ],
  },
  {
    id: "foot",
    name: "Bottom spreads out",
    art: "M8 58H56M18 52V22H46V52M14 58Q14 52 18 52H46Q50 52 50 58",
    fixes: [
      "Lower the bed temperature by 5 °C.",
      "The nozzle may be too close: run the bed calibration again.",
      "Turn on elephant foot compensation in the slicer (about 0.15 mm).",
    ],
  },
  {
    id: "gaps",
    name: "Holes and thin walls",
    art: "M8 58H56M16 58V22H48V58M22 30H28M34 30H42M20 40H26M36 42H44M24 50H32",
    fixes: [
      "Check the nozzle is not blocked: push some filament through by hand.",
      "Check the spool turns freely and is not tangled.",
      "Print a little hotter, 5 °C at a time.",
    ],
  },
];

export default function Doctor({ go }: { go: (v: string) => void }) {
  const [pick, setPick] = useState<string>("");
  const [n, setN] = useState(0);
  const [done, setDone] = useState(false);
  const p = PROBLEMS.find((x) => x.id === pick);
  return (
    <section className="doctor">
      <div className="libHead">
        <h1>Print Doctor</h1>
        <p className="lead">Tap the drawing that looks like your print. You get one fix at a time, easiest first.</p>
      </div>
      {!p ? (
        <div className="probs">
          {PROBLEMS.map((x) => (
            <button key={x.id} type="button" className="prob" onClick={() => { setPick(x.id); setN(0); setDone(false); }}>
              <svg viewBox="0 0 64 64" width="96" height="96" aria-hidden="true">
                <path d={x.art} fill="none" stroke="var(--ink)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <b>{x.name}</b>
            </button>
          ))}
        </div>
      ) : (
        <div className="fix">
          <svg viewBox="0 0 64 64" width="120" height="120" aria-hidden="true">
            <path d={p.art} fill="none" stroke="var(--ink)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {done ? (
            <>
              <h2>Great, it worked.</h2>
              <p className="lead">Your organizer is on its way to the counter.</p>
              <div className="actions">
                <button type="button" className="primary" onClick={() => go("make")}>
                  Back to my organizer
                </button>
                <button type="button" className="ghost" onClick={() => setPick("")}>
                  Another problem
                </button>
              </div>
            </>
          ) : n < p.fixes.length ? (
            <>
              <p className="tiny">
                Idea {n + 1} of {p.fixes.length} for “{p.name.toLowerCase()}”
              </p>
              <h2>{p.fixes[n]}</h2>
              <div className="actions">
                <button type="button" className="primary" onClick={() => setDone(true)}>
                  That fixed it
                </button>
                <button type="button" className="ghost" onClick={() => setN(n + 1)}>
                  Still wrong, next idea
                </button>
              </div>
            </>
          ) : (
            <>
              <h2>Still not right? Ask the community.</h2>
              <p className="lead">Post a photo on the Bambu Lab forum or r/3Dprinting, and say what you already tried: {p.fixes.length} fixes.</p>
              <div className="actions">
                <button type="button" className="ghost" onClick={() => setPick("")}>
                  Pick another drawing
                </button>
              </div>
            </>
          )}
          {!done && (
            <button type="button" className="link" onClick={() => setPick("")}>
              ← Not this one
            </button>
          )}
        </div>
      )}
      <p className="small">General tips for PLA. Every printer is a little different.</p>
    </section>
  );
}
