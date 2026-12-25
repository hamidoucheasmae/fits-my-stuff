"use client";
import { useState } from "react";
import type { Design } from "@/lib/designs";
import type { Space } from "@/lib/layout";

// [white part, coloured part, tile colour, part colour] in a 64 x 68 box.
const KIND: Record<string, [string, string, string, string]> = {
  rack: ["M22 30L25 14H39L42 30ZM20 58L25 40H39L44 58Z", "M6 58H58V64H6ZM10 30H54V35H10ZM10 6H15V58H10ZM49 6H54V58H49Z", "#FF8A3D", "#2743E0"],
  basket: ["M16 16H48V26L38 32V54H26V32L16 26Z", "M12 40H52V62H12Z", "#FFD23F", "#2743E0"],
  tamp: ["M10 42V34H26V42ZM15 34V18Q11 8 18 8T21 18V34ZM36 42V30H54V42Z", "M4 42H60V62H4Z", "#8CC9AE", "#FF8A3D"],
  pods: ["M12 4H52V62H12Z", "M21 20L25 10H39L43 20ZM21 38L25 28H39L43 38ZM21 56L25 46H39L43 56Z", "#F0447A", "#FFD23F"],
  filter: ["M12 30Q14 6 32 6T52 30Z", "M8 30H56V62H8Z", "#DDE3FF", "#F0447A"],
  tubes: ["M9 38V12H17V38ZM23 38V6H31V38ZM37 38V14H45V38ZM50 38V8H57V38Z", "M4 38H60V62H4Z", "#BFE8D4", "#8A4B22"],
  bottles: ["M10 44V22L14 16V6H20V16L24 22V44ZM28 44V26L32 20V10H37V20L41 26V44ZM45 44V22L48 16V6H53V16L56 22V44Z", "M4 44H60V62H4Z", "#FFD23F", "#F0447A"],
  mugs: ["M12 32V16H28V32ZM34 32V16H50V32ZM14 58V44H28V58ZM34 58V44H48V58Z", "M4 32H60V37H4ZM4 58H60V63H4ZM4 32H8V63H4ZM56 32H60V63H56Z", "#FF8A3D", "#2743E0"],
  shelf: ["M18 30V16H28V30ZM34 30V12H44V30ZM20 57V44H42V57Z", "M6 6H12V62H6ZM52 6H58V62H52ZM6 30H58V35H6ZM6 57H58V62H6Z", "#8CC9AE", "#2743E0"],
  spoon: ["M20 26V58H26V26C34 20 32 6 23 6S12 20 20 26ZM38 30V58H44V30C52 24 50 10 41 10S30 24 38 30Z", "M8 46H56V64H8Z", "#FFD23F", "#2743E0"],
  wall: ["M22 20H46V54H22Z", "M6 4H14V64H6ZM14 30H26V36H14Z", "#DDE3FF", "#2743E0"],
  box: ["M10 22H54V62H10Z", "M4 26H60V34H4ZM24 44H40V52H24Z", "#BFE8D4", "#8A4B22"],
};

const LIC = {
  personal: ["Personal use only", "lic-p"],
  nc: ["Remix with credit, no selling", "lic-nc"],
  by: ["Remix and sell, with credit", "lic-by"],
} as const;

export default function DesignRow({ d, size, space }: { d: Design; size?: string; space?: Space }) {
  const k = KIND[d.kind] || KIND.shelf;
  const fitsSize = size && d.sizes.includes(size);
  const [w, dp] = d.dims || [0, 0];
  const room = space ? space.w - space.reserveW : 0;
  const fitsSpace = space && w > 0 && dp > 0 ? w <= room && dp <= space.d : null;
  const lic = d.lic ? LIC[d.lic] : ["Check the licence", "lic-q"];
  const [broken, setBroken] = useState(false);
  const photo = d.img && !broken ? d.img + "?x-oss-process=image/resize,w_320/ignore-error,1" : "";
  return (
    <a className="design" href={d.url} target="_blank" rel="noopener noreferrer">
      {photo ? (
        <span className="tile photo">
          <img src={photo} alt={"Photo of " + d.title + " by its designer"} loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
          <em>{d.site}</em>
        </span>
      ) : (
      <span className="tile" style={{ background: "var(--sunk)" }}>
        <svg width="46" height="50" viewBox="0 0 64 68" aria-hidden="true">
          <g stroke="#16181D" strokeWidth="2.5" strokeLinejoin="round">
            <path d={k[1]} fill="#fff" />
            <path d={k[0]} fill="var(--accent)" />
          </g>
        </svg>
      </span>
      )}
      <span className="dBody">
        <b>{d.title}</b>
        <span className="by">
          {d.by ? `by ${d.by}` : "designer named on the page"} · {d.site}
        </span>
        {d.note ? <span className="note">{d.note}</span> : <span className="note warn">Size not stated, check first</span>}
        <span className="tags">
          <i className={"tag " + lic[1]}>{lic[0]}</i>
          {fitsSize && <i className="tag t-fit">Fits your size</i>}
          {fitsSpace === true && <i className="tag t-fit">Fits your space</i>}
          {fitsSpace === false && <i className="tag t-no">Too big for your space</i>}
          {d.new && <i className="tag t-new">New</i>}
        </span>
      </span>
      <svg className="out" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 13L13 5M6 5h7v7" />
      </svg>
    </a>
  );
}
