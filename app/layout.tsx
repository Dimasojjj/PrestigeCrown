import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";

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
    default: "PRESTIGE CROWN | Drive Your Prestige",
    template: "%s | PRESTIGE CROWN",
  },
  description:
    "A considered destination for exceptional automobiles. Explore the PRESTIGE CROWN collection and connect with our automotive concierge.",
  applicationName: "PRESTIGE CROWN",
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
      className={`${displayFont.variable} ${interfaceFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
