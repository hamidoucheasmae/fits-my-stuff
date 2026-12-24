# Fits My Stuff

Measure the space, tap your coffee gear, and see a 3D-printable organizer grow to fit.
Next.js (App Router) + TypeScript, no other dependencies.

## Run it

    npm install
    npm run dev        # http://localhost:3000
    npm run build      # static site in out/

`PREVIEW=1 npm run build` makes a copy with relative paths (used for the private claude.ai preview).

## Where things are

- `lib/objects.ts`: coffee objects and their standard sizes (mm), space presets, printers, colours
- `lib/designs.ts`: the library of real designs (link + designer credit + licence). One line per design.
- `lib/layout.ts`: the layout engine. Shapes, fit to space, fit to print bed, warnings, Best fit.
- `components/Maker.tsx`: the 6-step builder. `FrontView` (to scale), `Iso` (drawn 3D), `BedView`.
- `components/Library.tsx`, `Doctor.tsx`, `Home.tsx`, `About.tsx`

## Not real yet

- Download STL (next step: OpenSCAD in the browser, fed by `lib/layout.ts`)
- The 3D view is a drawing. Some sizes are estimates (marked `est` in objects.ts).
