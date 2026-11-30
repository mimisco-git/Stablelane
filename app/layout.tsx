import type { Metadata } from "next";
import "./globals.css";
import localFont from "next/font/local";
import { siteConfig } from "@/lib/site";

// Fonts ship with the app (Fontsource, OFL-1.1) so builds never depend on Google Fonts.
const cormorant = localFont({
  variable: "--font-cormorant",
  display: "swap",
  src: [
    { path: "./fonts/cormorant-garamond-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/cormorant-garamond-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/cormorant-garamond-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  fallback: ["Georgia", "serif"],
});

const inter = localFont({
  variable: "--font-inter",
  display: "swap",
  src: [{ path: "./fonts/inter-latin-wght-normal.woff2", weight: "100 900", style: "normal" }],
  fallback: ["system-ui", "sans-serif"],
});

const dmMono = localFont({
  variable: "--font-mono",
  display: "swap",
  src: [
    { path: "./fonts/dm-mono-latin-300-normal.woff2", weight: "300", style: "normal" },
    { path: "./fonts/dm-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/dm-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
  ],
  fallback: ["ui-monospace", "monospace"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: `${siteConfig.name} | Settlement Infrastructure for the Global Freelance Economy`,
  description: "Stablelane is a stablecoin-native revenue OS built on Arc. Milestone escrow, AI-powered invoice management, payout splits, and an on-chain Revenue Passport. Powered by Circle.",
  icons: {
    icon: "/favicon.svg",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: `${siteConfig.name} | Settlement Infrastructure for the Global Freelance Economy`,
    description: "Stablelane is a stablecoin-native revenue OS built on Arc. Milestone escrow, AI-powered invoice management, payout splits, and an on-chain Revenue Passport. Powered by Circle.",
    images: ["/og/stablelane-og.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} | Settlement Infrastructure for the Global Freelance Economy`,
    description: "Stablelane is a stablecoin-native revenue OS built on Arc. Milestone escrow, AI-powered invoice management, payout splits, and an on-chain Revenue Passport. Powered by Circle.",
    images: ["/og/stablelane-og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${cormorant.variable} ${inter.variable} ${dmMono.variable}`}>
        {children}
      </body>
    </html>
  );
}
