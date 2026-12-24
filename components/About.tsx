import { DESIGNS } from "@/lib/designs";

export default function About() {
  const sites = Object.entries(
    DESIGNS.reduce<Record<string, number>>((a, d) => {
      a[d.site] = (a[d.site] || 0) + 1;
      return a;
    }, {})
  );
  return (
    <section className="about">
      <h1>About Fits My Stuff</h1>
      <p className="lead">An open-source site that joins UX and 3D printing: an organizer shaped by the things you own and the space you have.</p>
      <h2>Credit and licences</h2>
      <p>
        Every ready-made design links to its original page and names its designer. We never host or copy the files. Most designs are for personal use only, so please don’t sell prints of them without asking the designer.
      </p>
      <ul className="bars">
        {sites.map(([s, n]) => (
          <li key={s}>
            <span>{s}</span>
            <i style={{ width: `${(n / DESIGNS.length) * 100}%` }} />
            <b>{n}</b>
          </li>
        ))}
      </ul>
      <h2>What is not real yet</h2>
      <ul>
        <li>Download STL makes no file yet. The sizes are worked out in millimetres, ready for a file maker.</li>
        <li>The 3D view is a drawing, not a real model.</li>
        <li>Some sizes are estimates (beans, cups, spoons, knock box, AeroPress). Moka widths vary by brand: measure yours.</li>
      </ul>
    </section>
  );
}
