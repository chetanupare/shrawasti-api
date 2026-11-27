import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/admin/", "/api/provider/", "/login", "/dashboard", "/admin"],
      },
      {
        userAgent: "Googlebot",
        allow: "/",
        disallow: ["/api/admin/", "/api/provider/", "/login", "/dashboard", "/admin"],
      },
      {
        userAgent: "Bingbot",
        allow: "/",
        disallow: ["/api/admin/", "/api/provider/", "/login", "/dashboard", "/admin"],
      },
    ],
    sitemap: "https://www.shrawasticare.com/sitemap.xml",
    host: "https://www.shrawasticare.com",
  };
}
