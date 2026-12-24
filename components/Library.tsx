"use client";
import { OBJECTS, OBJ } from "@/lib/objects";
import { DESIGNS } from "@/lib/designs";
import { spaceOf, type State } from "@/lib/state";
import { ObjectIcon } from "./Art";
import DesignRow from "./DesignRow";

type Props = { s: State; set: (p: Partial<State> | ((s: State) => Partial<State>)) => void; go: (v: string) => void };

export default function Library({ s, set, go }: Props) {
  const f = s.lib;
  const setF = (p: Partial<State["lib"]>) => set((x) => ({ lib: { ...x.lib, ...p } }));
  const space = spaceOf(s);
  const ofObj = DESIGNS.filter((d) => !f.o || d.o === f.o);
  const sizes = [...new Set(ofObj.flatMap((d) => d.sizes))].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  const sites = [...new Set(DESIGNS.map((d) => d.site))];
  const list = ofObj
    .filter((d) => !f.kind || d.kind === f.kind)
    .filter((d) => !f.site || d.site === f.site)
    .filter((d) => !f.size || d.sizes.includes(f.size) || !d.sizes.length);
  const cats = [...OBJECTS.map((o) => o.id), "xbloom"];
  const label = (id: string) => (id === "xbloom" ? "xBloom" : OBJ[id].name);

  return (
    <section className="library">
      <div className="libHead">
        <h1>Ready-made designs</h1>
        <p className="lead">
          {DESIGNS.length} real designs from MakerWorld, Printables, Thingiverse and Cults. Every row opens the original page, with credit to the person who made it.
        </p>
      </div>
      <div className="libGrid">
        <aside className="filters" aria-label="Filters">
          <h3>Object</h3>
          <div className="chips col">
            <button type="button" className={!f.o ? "chip on" : "chip"} onClick={() => setF({ o: "", size: "", kind: "" })}>
              All · {DESIGNS.length}
            </button>
            {cats.map((id) => {
              const n = DESIGNS.filter((d) => d.o === id).length;
              return (
                <button key={id} type="button" className={f.o === id ? "chip on" : "chip"} aria-pressed={f.o === id} onClick={() => setF({ o: id, size: "", kind: "" })}>
                  {OBJ[id] && <ObjectIcon o={OBJ[id]} size={22} />}
                  {label(id)} · {n}
                </button>
              );
            })}
          </div>
          {f.o === "moka" && (
            <>
              <h3>What for?</h3>
              <div className="chips">
                {[["", "Both"], ["rack", "Store the pot"], ["basket", "Fill the basket"]].map(([k, l]) => (
                  <button key={k} type="button" className={f.kind === k ? "chip on" : "chip"} onClick={() => setF({ kind: k })}>
                    {l}
                  </button>
                ))}
              </div>
            </>
          )}
          {f.o && sizes.length > 1 && (
            <>
              <h3>{OBJ[f.o]?.ask || "Size"}</h3>
              <div className="chips">
                {["", ...sizes].map((z) => (
                  <button key={z} type="button" className={f.size === z ? "chip on" : "chip"} onClick={() => setF({ size: z })}>
                    {z || "All"}
                  </button>
                ))}
              </div>
            </>
          )}
          <h3>Site</h3>
          <div className="chips">
            {["", ...sites].map((x) => (
              <button key={x} type="button" className={f.site === x ? "chip on" : "chip"} onClick={() => setF({ site: x })}>
                {x || "All"}
              </button>
            ))}
          </div>
        </aside>
        <div className="results">
          <p className="count">
            {list.length} {list.length === 1 ? "design" : "designs"}
            {f.size ? " (designs with no stated size are included, check them first)" : ""}
          </p>
          {list.map((d) => (
            <DesignRow key={d.id} d={d} size={f.size || undefined} space={space} />
          ))}
          {!list.length && (
            <div className="gapCard">
              <b>Nothing here yet.</b>
              <p>Be the first: make one with your own sizes, then share it.</p>
              <button type="button" className="primary" onClick={() => go("make")}>
                Make my own
              </button>
            </div>
          )}
          <div className="gapCard soft">
            <b>Found a design we missed?</b>
            <p>Coming soon: send a link and we add it with the designer’s name.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
