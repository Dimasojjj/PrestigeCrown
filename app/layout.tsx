import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  Manrope,
  JetBrains_Mono,
} from "next/font/google";

import "./globals.css";
import MotionProvider from "./components/MotionProvider";

const displayFont = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const interfaceFont = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const monoFont = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "PRESTIGE CROWN | Curated Automotive Showroom",
    template: "%s | PRESTIGE CROWN",
  },
  description:
    "Explore a curated collection of pre-owned collector and performance vehicles, detailed specifications, personal concierge assistance, and a transparent auction experience.",
  applicationName: "PRESTIGE CROWN",
  other: {
    "page-type": "product",
    "site-kind": "business",
  },
  appleWebApp: {
    capable: true,
    title: "PRESTIGE CROWN",
    statusBarStyle: "black-translucent",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-type="product"
      className={`${displayFont.variable} ${interfaceFont.variable} ${monoFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
