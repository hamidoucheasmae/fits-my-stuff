"use client";
import { useMemo, useState } from "react";
import { OBJECTS, OBJ, MACHINES, PRINTERS, SPACE_PRESETS, COLORS } from "@/lib/objects";
import { DESIGNS } from "@/lib/designs";
import { SHAPES, build, bestFit, type Model } from "@/lib/layout";
import { itemsOf, spaceOf, machineOf, bedOf, colorOf, type State } from "@/lib/state";
import { ObjectIcon } from "./Art";
import FrontView from "./FrontView";
import ThreeView from "./ThreeView";
import Iso from "./Iso";
import BedView from "./BedView";
import PhotoMeasure from "./PhotoMeasure";
import DesignRow from "./DesignRow";

type Props = { s: State; set: (p: Partial<State> | ((s: State) => Partial<State>)) => void; go: (v: string) => void };

const STEPS = ["Your space", "Your things", "Sizes", "Shape", "Ready-made", "Print"];

const countFor = (id: string) => DESIGNS.filter((d) => d.o === id).length;

function Num({ id, label, value, onChange, min, max, suffix = "mm" }: { id: string; label: string; value: number; onChange: (n: number) => void; min: number; max: number; suffix?: string }) {
  const clamp = (n: number) => Math.max(min, Math.min(max, Math.round(n)));
  return (
    <div className="num">
      <label htmlFor={id}>{label}</label>
      <div className="numRow">
        <button type="button" aria-label={`Less ${label}`} onClick={() => onChange(clamp(value - 10))}>
          −
        </button>
        <input id={id} type="number" inputMode="numeric" min={min} max={max} value={value} onChange={(e) => onChange(clamp(Number(e.target.value) || 0))} />
        <span className="unit">{suffix}</span>
        <button type="button" aria-label={`More ${label}`} onClick={() => onChange(clamp(value + 10))}>
          +
        </button>
      </div>
      <input type="range" aria-label={label} min={min} max={max} step={5} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

function Chip({ on, onClick, children, title }: { on: boolean; onClick: () => void; children: React.ReactNode; title?: string }) {
  return (
    <button type="button" className={on ? "chip on" : "chip"} aria-pressed={on} onClick={onClick} title={title}>
      {children}
    </button>
  );
}

function Warns({ m }: { m: Model }) {
  const icon = { stop: "✕", warn: "!", info: "i" };
  return (
    <ul className="warns">
      {m.ok && (
        <li className="w-ok">
          <b className="wi">✓</b>
          <span>
            It fits your space and your printer. {m.W} × {m.D} mm, {Math.round(m.top)} mm high with your things in it.
          </span>
        </li>
      )}
      {m.warns.map((w, n) => (
        <li key={n} className={"w-" + w.level}>
          <b className="wi">{icon[w.level]}</b>
          <span>
            {w.text}
            {w.fix && <em> {w.fix}</em>}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function Maker({ s, set, go }: Props) {
  const items = itemsOf(s);
  const space = spaceOf(s);
  const bed = bedOf(s);
  const machine = machineOf(s);
  const color = colorOf(s);
  const [view, setView] = useState<"3d" | "front">("3d");
  const [photoFor, setPhotoFor] = useState<string | null>(null);

  const fit = useMemo(() => bestFit(items, space, bed, s.heavyLow), [JSON.stringify(items.map((i) => [i.id, i.d, i.h])), JSON.stringify(space), JSON.stringify(bed), s.heavyLow]);
  const chosen = s.auto && fit.best ? fit.best.shape : s.shape;
  const model = items.length ? build(items, chosen, space, bed, s.heavyLow) : null;
  const byShape = Object.fromEntries(fit.all.map((m) => [m.shape, m]));

  const step = Math.min(s.step, STEPS.length - 1);
  const to = (n: number) => {
    set({ step: n });
    if (typeof window !== "undefined") document.getElementById("maker-top")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const setSpace = (p: Partial<State["space"]>) => set((x) => ({ space: { ...x.space, ...p, preset: "custom" } }));
  const toggle = (id: string) => set((x) => ({ picked: x.picked.includes(id) ? x.picked.filter((p) => p !== id) : [...x.picked, id] }));

  const status = !items.length ? (
    <span className="pill">Pick at least one thing</span>
  ) : model?.ok ? (
    <span className="pill ok">
      ✓ Fits · {model.W} × {model.D} × {Math.round(model.top)} mm
    </span>
  ) : (
    <span className="pill bad">✕ {model?.warns.find((w) => w.level === "stop")?.text.split(":")[0] || "Doesn't fit"}</span>
  );

  return (
    <section className="maker" id="maker-top">
      <ol className="stepper" aria-label="Steps">
        {STEPS.map((t, n) => (
          <li key={t}>
            <button type="button" className={n === step ? "on" : n < step ? "done" : ""} aria-current={n === step ? "step" : undefined} onClick={() => to(n)}>
              <span className="sn">{n + 1}</span>
              <span className="st">{t}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="makerGrid">
        <div className="stage">
          <div className="stageHead">
            {status}
            <span className="shapeName">{model ? SHAPES.find((x) => x.id === chosen)?.label : ""}</span>
          </div>
          <div className="viewSwitch" role="group" aria-label="View">
            <button type="button" aria-pressed={view === "3d"} onClick={() => setView("3d")}>3D</button>
            <button type="button" aria-pressed={view === "front"} onClick={() => setView("front")}>Front, to scale</button>
          </div>
          {view === "3d" ? (
            <ThreeView
              model={model}
              space={space}
              machine={machine}
              color={color}
              name={s.name}
              showItems={step === 5 ? s.showItems : true}
              focus={step === 0 ? "space" : "things"}
              fallback={step === 5 && model ? <Iso model={model} color={color} name={s.name} showItems={s.showItems} /> : <FrontView model={model} space={space} machine={machine} color={color} />}
            />
          ) : (
            <>
              <FrontView model={model} space={space} machine={machine} color={color} />
              <p className="stageNote">Front view, to scale. Dashed box = your space.</p>
            </>
          )}
        </div>

        <div className="panel">
          {step === 0 && (
            <>
              <h2>Where will it go?</h2>
              <p className="lead">Measure the spot once. The organizer grows to fit your things and stays inside this space.</p>
              <div className="presets">
                {SPACE_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={s.space.preset === p.id ? "preset on" : "preset"}
                    aria-pressed={s.space.preset === p.id}
                    onClick={() => set({ space: { w: p.w, d: p.d, h: p.h, preset: p.id } })}
                  >
                    <PresetIcon id={p.id} />
                    <b>{p.label}</b>
                    <small>{p.h ? `${p.w} × ${p.d} × ${p.h}` : `${p.w} × ${p.d}, open above`}</small>
                  </button>
                ))}
              </div>
              <div className="nums">
                <Num id="sw" label="Width" value={s.space.w} min={100} max={2000} onChange={(w) => setSpace({ w })} />
                <Num id="sd" label="Depth" value={s.space.d} min={60} max={800} onChange={(d) => setSpace({ d })} />
                {s.space.h > 0 ? (
                  <Num id="sh" label="Height" value={s.space.h} min={60} max={1500} onChange={(h) => setSpace({ h })} />
                ) : (
                  <div className="num">
                    <span className="lbl">Height</span>
                    <p className="free">Free, nothing above</p>
                  </div>
                )}
              </div>
              <label className="check">
                <input id="openTop" type="checkbox" checked={s.space.h <= 0} onChange={(e) => setSpace({ h: e.target.checked ? 0 : 450 })} />
                Nothing above it (no cabinet or shelf)
              </label>
              <h3>Is a machine already there?</h3>
              <div className="machines">
                {MACHINES.map((m) => (
                  <button key={m.id} type="button" className={"machineBtn" + (s.machine === m.id ? " on" : "")} aria-pressed={s.machine === m.id} onClick={() => set({ machine: m.id })}>
                    {m.brand && !m.label.startsWith(m.brand) && <small>{m.brand}</small>}
                    <b>{m.label}</b>
                    {m.w > 0 && m.id !== "custom" && <small>{m.w} × {m.d} × {m.h} mm</small>}
                  </button>
                ))}
              </div>
              {s.machine !== "none" && s.machine !== "custom" && <p className="mm">Sizes from each maker&apos;s own page. Measure yours if it has a different model number.</p>}
              {machine && machine.d > s.space.d && (
                <p className="machineWarn">
                  Your {machine.label} is {machine.d} mm deep, so it sticks out past your {s.space.d} mm space. Check the depth you measured.
                </p>
              )}
              {machine && s.space.h > 0 && machine.h > s.space.h && (
                <p className="machineWarn">
                  Your {machine.label} is {machine.h} mm high, taller than your {s.space.h} mm space.
                </p>
              )}
              {s.machine === "custom" && <Num id="mw" label="Machine width" value={s.machineW} min={80} max={800} onChange={(machineW) => set({ machineW })} />}
              <h3>Your printer</h3>
              <div className="chips">
                {PRINTERS.map((p) => (
                  <Chip key={p.id} on={s.printer === p.id} onClick={() => set({ printer: p.id })} title={`${p.x} × ${p.y} × ${p.z} mm`}>
                    {p.label} · {p.x}
                  </Chip>
                ))}
              </div>
              <Nav next={() => to(1)} nextLabel="Next: your things" />
            </>
          )}

          {step === 1 && (
            <>
              <h2>What lives at your coffee station?</h2>
              <p className="lead">Tap everything you want a spot for. Standard sizes are filled in for you.</p>
              <div className="things">
                {OBJECTS.map((o) => {
                  const on = s.picked.includes(o.id);
                  const n = countFor(o.id);
                  return (
                    <button key={o.id} type="button" className={on ? "thing on" : "thing"} aria-pressed={on} onClick={() => toggle(o.id)}>
                      <ObjectIcon o={o} size={52} />
                      <span>
                        <b>{o.name}</b>
                        <small>{n ? `${n} ready-made` : "None yet"}</small>
                      </span>
                      <i className="tick" aria-hidden="true">
                        {on ? "✓" : "+"}
                      </i>
                    </button>
                  );
                })}
              </div>
              <Nav back={() => to(0)} next={() => to(2)} nextLabel="Next: sizes" disabled={!items.length} />
            </>
          )}

          {step === 2 && (
            <>
              <h2>Check the sizes</h2>
              <p className="lead">Pick the standard size, slide to your own, or measure it from a photo with a card next to it.</p>
              <div className="sizes">
                {items.map((i) => {
                  const o = OBJ[i.id];
                  const z = s.sizes[i.id];
                  const setZ = (p: Partial<State["sizes"][string]>) => set((x) => ({ sizes: { ...x.sizes, [i.id]: { ...x.sizes[i.id], ...p } } }));
                  return (
                    <div key={i.id} className="sizeRow">
                      <div className="sizeHead">
                        <ObjectIcon o={o} size={44} />
                        <div>
                          <b>{o.name}</b>
                          <small>
                            {o.ask}
                            {o.est ? " · sizes are estimates" : ""}
                          </small>
                        </div>
                      </div>
                      <div className="chips">
                        {o.sizes.map((p, n) => (
                          <Chip key={p.label} on={z.n === n} onClick={() => setZ({ n, d: p.d, h: p.h })}>
                            {p.label}
                          </Chip>
                        ))}
                        <Chip on={z.n === -1} onClick={() => setZ({ n: -1 })}>
                          My own
                        </Chip>
                        <button type="button" className="chip photoChip" aria-expanded={photoFor === i.id} onClick={() => setPhotoFor(photoFor === i.id ? null : i.id)}>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">
                            <path d="M3 8h4l2-3h6l2 3h4v12H3Z" />
                            <circle cx="12" cy="13" r="4" />
                          </svg>
                          From a photo
                        </button>
                      </div>
                      {photoFor === i.id && (
                        <PhotoMeasure
                          name={o.name}
                          onClose={() => setPhotoFor(null)}
                          onUse={(d, h) => {
                            setZ({ n: -1, d, h });
                            setPhotoFor(null);
                          }}
                        />
                      )}
                      {z.n === -1 && (
                        <div className="nums two">
                          <Num id={"d-" + i.id} label="Widest part" value={z.d} min={30} max={250} onChange={(d) => setZ({ d })} />
                          <Num id={"h-" + i.id} label="Height" value={z.h} min={30} max={450} onChange={(h) => setZ({ h })} />
                        </div>
                      )}
                      <p className="mm">
                        {z.d} mm wide, {z.h} mm high
                      </p>
                    </div>
                  );
                })}
              </div>
              <Nav back={() => to(1)} next={() => to(3)} nextLabel="Next: shape" />
            </>
          )}

          {step === 3 && (
            <>
              <h2>Choose a shape</h2>
              <p className="lead">Each shape is checked against your space and your printer.</p>
              <label className="check big">
                <input id="auto" type="checkbox" checked={s.auto} onChange={(e) => set({ auto: e.target.checked, shape: chosen })} />
                <span>
                  <b>Best fit</b> picks for me
                </span>
              </label>
              <div className="shapes">
                {SHAPES.map((sh) => {
                  const m = byShape[sh.id];
                  const stop = m?.warns.find((w) => w.level === "stop");
                  const on = chosen === sh.id;
                  return (
                    <button key={sh.id} type="button" className={"shape" + (on ? " on" : "") + (m && !m.ok ? " no" : "")} aria-pressed={on} onClick={() => set({ shape: sh.id, auto: false })}>
                      <svg viewBox="0 0 48 36" width="64" height="48" aria-hidden="true">
                        <path d={sh.icon} fill="var(--card)" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
                      </svg>
                      <b>{sh.label}</b>
                      <small>{!m ? "" : m.ok ? `${m.W} × ${m.D} mm` : stop?.text.split(":")[0]}</small>
                      {s.auto && fit.best?.shape === sh.id && <i className="badge">Best fit</i>}
                    </button>
                  );
                })}
              </div>
              {!fit.best && items.length > 0 && (
                <p className="callout bad">Nothing fits this space yet. Remove something, pick smaller sizes, or make the space bigger.</p>
              )}
              <label className="check">
                <input id="heavy" type="checkbox" checked={s.heavyLow} onChange={(e) => set({ heavyLow: e.target.checked })} />
                Heavy things at the bottom
              </label>
              {model && <Warns m={model} />}
              <Nav back={() => to(2)} next={() => to(4)} nextLabel="Next: ready-made designs" />
            </>
          )}

          {step === 4 && (
            <>
              <h2>Someone may have made it already</h2>
              <p className="lead">Real designs for the things you picked. Each one links to its designer. We never copy files.</p>
              {items.map((i) => {
                const list = DESIGNS.filter((d) => d.o === i.id);
                const size = OBJ[i.id].sizes[s.sizes[i.id]?.n ?? -1]?.label;
                const sorted = list.slice().sort((a, b) => Number(size ? b.sizes.includes(size) : 0) - Number(size ? a.sizes.includes(size) : 0));
                return (
                  <div key={i.id} className="readyGroup">
                    <div className="readyHead">
                      <ObjectIcon o={OBJ[i.id]} size={40} />
                      <b>{i.name}</b>
                      <span>{list.length ? `${list.length} designs` : "None yet"}</span>
                    </div>
                    {list.length ? (
                      <>
                        {sorted.slice(0, 3).map((d) => (
                          <DesignRow key={d.id} d={d} size={size} space={space} />
                        ))}
                        {list.length > 3 && (
                          <button type="button" className="link" onClick={() => { set((x) => ({ lib: { ...x.lib, o: i.id, size: "", kind: "" } })); go("designs"); }}>
                            See all {list.length} →
                          </button>
                        )}
                      </>
                    ) : (
                      <p className="gap">Nobody shared one yet. Make yours here, and you could be the first to publish it.</p>
                    )}
                  </div>
                );
              })}
              <Nav back={() => to(3)} next={() => to(5)} nextLabel="Next: make mine" />
            </>
          )}

          {step === 5 && model && (
            <>
              <h2>Make it yours</h2>
              <div className="chips colors">
                {COLORS.map((c, n) => (
                  <button key={c.name} type="button" className={s.color === n ? "swatch on" : "swatch"} aria-pressed={s.color === n} onClick={() => set({ color: n })} style={{ background: c.top }} aria-label={c.name} title={c.name} />
                ))}
              </div>
              <div className="field">
                <label htmlFor="nm">Name on the front</label>
                <input id="nm" type="text" maxLength={16} value={s.name} placeholder="Asmae's coffee" onChange={(e) => set({ name: e.target.value })} />
              </div>
              <label className="check">
                <input id="items" type="checkbox" checked={s.showItems} onChange={(e) => set({ showItems: e.target.checked })} />
                Show my things in the 3D view
              </label>
              <h3>On your {bed.label} bed</h3>
              <BedView model={model} bed={bed} color={color.top} />
              <Warns m={model} />
              <div className="actions">
                <button type="button" className="primary" disabled title="Coming next: a real file made with OpenSCAD">
                  Download STL · coming soon
                </button>
                <button type="button" className="ghost" onClick={() => go("doctor")}>
                  Print went wrong? Ask Print Doctor
                </button>
              </div>
              <p className="small">The STL button is not real yet. Every size above is in millimetres, ready for the file maker.</p>
              <Nav back={() => to(4)} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function Nav({ back, next, nextLabel, disabled }: { back?: () => void; next?: () => void; nextLabel?: string; disabled?: boolean }) {
  return (
    <div className="nav">
      {back ? (
        <button type="button" className="ghost" onClick={back}>
          ← Back
        </button>
      ) : (
        <span />
      )}
      {next && (
        <button type="button" className="primary" onClick={next} disabled={disabled}>
          {nextLabel} →
        </button>
      )}
    </div>
  );
}

function PresetIcon({ id }: { id: string }) {
  const p: Record<string, string> = {
    cabinet: "M2 2H46V12H2ZM2 34H46M10 34V22H20V34M26 34V26H38V34",
    shelf: "M2 6H46M2 34H46M8 34V20H16V34M22 34V14H30V34M34 34V24H42V34",
    corner: "M2 34H46M6 34V4M12 34V22H22V34M28 34V16H38V34",
    drawer: "M2 10H46V34H2ZM2 16H46M18 13H30M8 30V22H18V30M24 30V24H40V30",
  };
  return (
    <svg viewBox="0 0 48 36" width="56" height="42" aria-hidden="true">
      <path d={p[id]} fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
