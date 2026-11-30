import type { Metadata, Viewport } from "next";
import "./fonts.css";
import "./globals.css";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: `${siteConfig.name} | Settlement Infrastructure for the Global Freelance Economy`,
  description: "Stablelane is a stablecoin-native revenue OS built on Arc. Milestone escrow, AI-powered invoice management, payout splits, and an on-chain Revenue Passport. Powered by Circle.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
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

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#060e09",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/cormorant-garamond-latin-500-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
