import { fetchSitemap } from "../../api/site";
import type { Language } from "../../api/types";
import { localPath } from "../../i18n/language";
import { readConfig } from "../../seo/config";

const FIXED_PAGES = ["/", "/blogi", "/tilaa-kyyti", "/tietosuoja"];
const LANGUAGES: Language[] = ["fi", "en"];

const escapeXml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Sivukartta: näkyvät palvelut ja postaukset kummallakin kielellä (arkkitehtuuri.md). */
export async function loader(): Promise<Response> {
  const { siteUrl } = readConfig();
  const { services, blogPosts } = await fetchSitemap();
  const pages: { path: string; updatedAt?: string }[] = [
    ...FIXED_PAGES.map((path) => ({ path })),
    ...services.map((s) => ({ path: `/palvelut/${s.slug}`, updatedAt: s.updatedAt })),
    ...blogPosts.map((p) => ({ path: `/blogi/${p.slug}`, updatedAt: p.updatedAt })),
  ];
  const urls = pages.flatMap(({ path, updatedAt }) =>
    LANGUAGES.map((lang) => {
      const lastmod = updatedAt ? `<lastmod>${escapeXml(updatedAt)}</lastmod>` : "";
      return `<url><loc>${escapeXml(siteUrl + localPath(lang, path))}</loc>${lastmod}</url>`;
    }),
  );
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    "</urlset>",
  ].join("\n");
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
