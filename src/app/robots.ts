import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/admin/", "/api/provider/", "/login"],
      },
      {
        userAgent: "Googlebot",
        allow: "/",
        disallow: ["/api/admin/", "/api/provider/", "/login"],
      },
      {
        userAgent: "Bingbot",
        allow: "/",
        disallow: ["/api/admin/", "/api/provider/", "/login"],
      },
    ],
    sitemap: "https://www.shrawasticare.com/sitemap.xml",
    host: "https://www.shrawasticare.com",
  };
}
