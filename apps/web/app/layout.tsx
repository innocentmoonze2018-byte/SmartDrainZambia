import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "@fontsource/manrope/800.css";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "SmartDrain Zambia", template: "%s | SmartDrain Zambia" },
  description: "The Living City — SmartDrain connects communities, drainage infrastructure and engineering intelligence to build more resilient Zambian cities.",
  keywords: ["SmartDrain Zambia", "drainage", "Lusaka", "civil engineering", "geospatial", "civic technology"],
  openGraph: {
    title: "SmartDrain Zambia — The Living City",
    description: "Every drop has a path. Every city has a story. Explore the drainage network and report an observation.",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
