import type { MetaDescriptor } from "react-router";
import type { Language } from "../api/types";
import { translator } from "../i18n";
import { localPath } from "../i18n/language";
import type { SiteConfig } from "./config";
import { taxiService } from "./structuredData";

const DESCRIPTION_LENGTH = 155;

interface PageInfo {
  lang: Language;
  /** Suomenkielinen polku, esim. `/palvelut/kela-kyydit`. */
  path: string;
  title: string;
  description: string;
  image?: string | undefined;
  /** Kieli, jonka polku on ensisijainen osoite. Blogissa kirjoituskieli (B13), muuten sivun kieli. */
  canonicalLang?: Language;
}

/** `root`in loaderin asetukset `meta`-funktion parametrista. */
export function configOf(matches: readonly unknown[]): SiteConfig | undefined {
  const root = matches[0] as { loaderData?: SiteConfig } | undefined;
  return root?.loaderData;
}

/** Teksti hakutuloksen kuvaukseksi: yhdelle riville ja sanan kohdalta poikki. */
export function toDescription(text: string): string {
  const line = text.replace(/\s+/g, " ").trim();
  if (line.length <= DESCRIPTION_LENGTH) return line;
  return `${line.slice(0, DESCRIPTION_LENGTH).replace(/\s+\S*$/, "")}…`;
}

/** Otsikko, kuvaus, kieliversiot, jakokuva ja yrityksen tiedot (P8, 010 O9, A91). */
export function pageMeta(config: SiteConfig | undefined, page: PageInfo): MetaDescriptor[] {
  if (!config) return notFoundMeta(page.lang);
  const { siteUrl } = config;
  const address = (lang: Language) => siteUrl + localPath(lang, page.path);
  const canonical = address(page.canonicalLang ?? page.lang);
  const image = siteUrl + (page.image ?? config.defaultOgImage);
  const title = `${page.title} – ${translator(page.lang)("site.titleSuffix")}`;
  return [
    { title },
    { name: "description", content: page.description },
    { tagName: "link", rel: "canonical", href: canonical },
    { tagName: "link", rel: "alternate", hrefLang: "fi", href: address("fi") },
    { tagName: "link", rel: "alternate", hrefLang: "en", href: address("en") },
    { tagName: "link", rel: "alternate", hrefLang: "x-default", href: address("fi") },
    { property: "og:type", content: "website" },
    { property: "og:title", content: title },
    { property: "og:description", content: page.description },
    { property: "og:url", content: canonical },
    { property: "og:image", content: image },
    { property: "og:locale", content: page.lang === "fi" ? "fi_FI" : "en_GB" },
    { name: "twitter:card", content: "summary_large_image" },
    { "script:ld+json": taxiService(siteUrl, siteUrl + config.defaultOgImage) },
  ];
}

/** Virhesivu: ei hakutuloksiin. */
export function notFoundMeta(lang: Language): MetaDescriptor[] {
  const t = translator(lang);
  return [
    { title: `${t("notFound.metaTitle")} – ${t("site.name")}` },
    { name: "robots", content: "noindex" },
  ];
}
