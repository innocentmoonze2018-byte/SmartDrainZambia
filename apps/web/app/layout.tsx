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
  description: "Smarter Drainage. Safer Communities. Resilient Cities. Report, locate and monitor drainage problems in Lusaka and beyond.",
  keywords: ["SmartDrain Zambia", "drainage", "Lusaka", "civil engineering", "geospatial", "civic technology"],
  openGraph: {
    title: "SmartDrain Zambia",
    description: "Building safer communities through smarter drainage.",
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
