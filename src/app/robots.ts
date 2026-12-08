import type { MetadataRoute } from "next";

// Crawl policy: the marketing site is fully indexable; the authenticated app
// and the sign-in funnel are not meant for search.
//
// Only /app/ is blocked from crawling. The funnel pages (/login, /register,
// /onboarding and the rest) are deliberately NOT listed here: they send a
// noindex tag from their layouts, and Google can only read that tag if it is
// allowed to fetch the page. Blocking them here as well made Search Console
// report them as "Indexed, though blocked by robots.txt".
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/app/"],
    },
    sitemap: "https://tryamiva.com/sitemap.xml",
  };
}
