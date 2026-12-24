import { readConfig } from "../../seo/config";

/** Hakukoneet eivät käy hallinnassa, ja sivukartta kerrotaan niille. */
export function loader(): Response {
  const lines = [
    "User-agent: *",
    "Disallow: /hallinta",
    "Disallow: /kirjaudu",
    "",
    `Sitemap: ${readConfig().siteUrl}/sitemap.xml`,
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
