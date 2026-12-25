import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fits My Stuff",
  description: "Measure your space, tap your coffee gear, and see a 3D-printable organizer grow to fit. Plus real ready-made designs from MakerWorld, Printables, Thingiverse and Cults, with credit.",
  other: {
    "claude:search":
      "A playful web tool for 3D printing: measure the space on your counter, pick your coffee gear, and an organizer grows to fit, checked against your printer bed. Bold flat colours and hand-drawn objects. Includes a library of real ready-made designs with designer credit and a Print Doctor that fixes failed prints. Like a product configurator or a parametric customizer.",
  },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gabarito:wght@500;600&family=Figtree:wght@400;500;600&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
