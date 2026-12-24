import type { FrontPageView } from "../../application/site/GetFrontPage.js";
import type { SitemapView } from "../../application/site/GetSitemap.js";
import { formatDateTime } from "./dateTime.js";
import { toPublicServiceResponse } from "./serviceContracts.js";

/** GET /api/site/home */
export function toFrontPageResponse(page: FrontPageView, timeZone: string) {
  return { ...page, services: page.services.map((s) => toPublicServiceResponse(s, timeZone)) };
}

/** GET /api/site/sitemap */
export function toSitemapResponse(sitemap: SitemapView, timeZone: string) {
  const withTime = <T extends { updatedAt: Date }>(item: T) => ({
    ...item,
    updatedAt: formatDateTime(item.updatedAt, timeZone),
  });
  return { services: sitemap.services.map(withTime), blogPosts: sitemap.blogPosts.map(withTime) };
}
