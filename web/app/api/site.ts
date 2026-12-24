import { data } from "react-router";
import type {
  HomeContent,
  Language,
  Page,
  PublicBlogPost,
  PublicService,
  RideOrderOptions,
  Settings,
  SitemapContent,
} from "./types";

/**
 * Julkisen sivuston tiedot. Näitä kutsuvat vain `loader`it palvelimella (A79), joten osoite on
 * API:n sisäinen osoite.
 */

/** Virheestä jää vain status: API:n koodi tai viesti ei päädy sivulle (ui.md, Tilat). */
async function siteFetch<T>(path: string): Promise<T> {
  const response = await fetch(`${process.env["API_INTERNAL_URL"]}${path}`).catch(() => null);
  if (!response) throw data(null, { status: 503 });
  if (response.status === 404) throw data(null, { status: 404 });
  if (!response.ok) throw data(null, { status: 502 });
  return (await response.json()) as T;
}

export const fetchHome = (lang: Language) => siteFetch<HomeContent>(`/api/site/home?lang=${lang}`);

export const fetchServices = (lang: Language) =>
  siteFetch<PublicService[]>(`/api/site/services?lang=${lang}`);

export const fetchService = (slug: string, lang: Language) =>
  siteFetch<PublicService>(`/api/site/services/${encodeURIComponent(slug)}?lang=${lang}`);

export const fetchBlog = (page: number) =>
  siteFetch<Page<PublicBlogPost>>(`/api/site/blog?page=${page}`);

export const fetchBlogPost = (slug: string) =>
  siteFetch<PublicBlogPost>(`/api/site/blog/${encodeURIComponent(slug)}`);

export const fetchSitemap = () => siteFetch<SitemapContent>("/api/site/sitemap");

export const fetchRideOrderOptions = () => siteFetch<RideOrderOptions>("/api/ride-orders/options");

export const fetchSettings = () => siteFetch<Settings>("/api/settings");
