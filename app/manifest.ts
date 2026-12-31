import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nyårsspelen",
    short_name: "Nyårsspelen",
    description: "Datingshow, Het moordspel och Sjoelen",
    start_url: "/",
    display: "standalone",
    background_color: "#111b36",
    theme_color: "#111b36",
    lang: "sv",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
