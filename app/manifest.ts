import type { MetadataRoute } from "next";

// Lets Android and desktop browsers install Stablelane with the right name, icon and colours.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Stablelane",
    short_name: "Stablelane",
    description: "Stablecoin invoicing with milestone escrow on Arc.",
    start_url: "/app",
    display: "standalone",
    background_color: "#030817",
    theme_color: "#060e09",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
