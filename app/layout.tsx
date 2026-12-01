import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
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

export const metadata: Metadata = {
  title: {
    default: "PRESTIGE CROWN | Curated Vehicle Collection",
    template: "%s | PRESTIGE CROWN",
  },
  description:
    "DRIVE YOUR PRESTIGE. Discover a considered automotive collection, personal concierge services, and a more thoughtful way to find your next vehicle.",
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
      lang="id"
      data-type="product"
      className={`${displayFont.variable} ${interfaceFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
