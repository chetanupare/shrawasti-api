import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Shrawasti Car & Bike Care",
    short_name: "Shrawasti Care",
    description:
      "India's premier doorstep car wash, bike detailing, and certified garage mechanics. Eco-friendly foam washing, interior steam sanitization, and live tracking.",
    start_url: "/",
    display: "standalone",
    background_color: "#0B1712",
    theme_color: "#1A6B3C",
    orientation: "portrait",
    categories: ["automotive", "business", "lifestyle", "utilities"],
    icons: [
      {
        src: "/images/icon.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/images/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
