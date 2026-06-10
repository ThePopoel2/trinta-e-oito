import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "38-0: the unbeaten season",
    short_name: "38-0",
    description:
      "Draft an XI from 35 years of football history and survive a 38-game season. One draw and perfection is gone.",
    start_url: "/",
    display: "standalone",
    background_color: "#0c2018",
    theme_color: "#0c2018",
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png" },
      { src: "/icons/512", sizes: "512x512", type: "image/png" },
    ],
  };
}
