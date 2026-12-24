"use client";
import { useEffect, useState } from "react";
import { useStore, VIEWS, type View } from "@/lib/state";
import Home from "./Home";
import Maker from "./Maker";
import Library from "./Library";
import Doctor from "./Doctor";
import About from "./About";

const NAV: [View, string][] = [
  ["make", "Make"],
  ["designs", "Designs"],
  ["doctor", "Print Doctor"],
  ["about", "About"],
];

// Views live in the URL hash (#make, #designs...), so a link opens the right one.
export default function App({ start = "home" }: { start?: View }) {
  const { state, set, reset } = useStore();
  const [view, setView] = useState<View>(start);

  useEffect(() => {
    const read = () => {
      const h = window.location.hash.replace("#", "") as View;
      setView(VIEWS.includes(h) ? h : start);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [start]);

  const go = (v: string) => {
    if (!VIEWS.includes(v as View)) return;
    if (window.location.hash !== "#" + v) window.location.hash = v;
    setView(v as View);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="app">
      <header className="top">
        <a href="#home" className="logo" onClick={(e) => { e.preventDefault(); go("home"); }}>
          <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
            <rect x="3" y="20" width="34" height="16" rx="4" fill="var(--tangerine)" stroke="var(--ink)" strokeWidth="3" />
            <path d="M9 20V8H17V20M21 20V12H31V20" fill="#fff" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
          </svg>
          <span>Fits My Stuff</span>
        </a>
        <nav aria-label="Main">
          {NAV.map(([v, l]) => (
            <a key={v} href={"#" + v} className={view === v ? "on" : ""} aria-current={view === v ? "page" : undefined} onClick={(e) => { e.preventDefault(); go(v); }}>
              {l}
            </a>
          ))}
        </nav>
      </header>
      <main>
        {view === "home" && <Home go={go} />}
        {view === "make" && <Maker s={state} set={set} go={go} />}
        {view === "designs" && <Library s={state} set={set} go={go} />}
        {view === "doctor" && <Doctor go={go} />}
        {view === "about" && <About />}
      </main>
      <footer className="foot">
        <span>Fits My Stuff · open source · designs belong to their makers</span>
        <button type="button" className="link" onClick={reset}>Start over</button>
      </footer>
    </div>
  );
}
