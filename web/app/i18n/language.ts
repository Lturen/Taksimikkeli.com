import { useSyncExternalStore } from "react";
import { useLocation } from "react-router";
import type { Language } from "../api/types";

/** Kieli: julkisella sivustolla osoitteesta (010 O4), hallinnassa laitteelta (A100). */

const STORAGE_KEY = "hallinnan-kieli";
const listeners = new Set<() => void>();

export const isAdminPath = (pathname: string) => /^\/(hallinta|kirjaudu)(\/|$)/.test(pathname);

export const languageOfPath = (pathname: string): Language =>
  /^\/en(\/|$)/.test(pathname) ? "en" : "fi";

/** Suomenkielinen polku sivun kielellä: `/blogi` → `/en/blogi`, `/#kalusto` → `/en#kalusto`. */
export function localPath(lang: Language, path: string): string {
  if (lang === "fi") return path;
  return `/en${path.replace(/^\/(?=$|[#?])/, "")}`;
}

/** Osoite ilman kielietuliitettä. */
export const finnishPath = (pathname: string): string =>
  languageOfPath(pathname) === "en" ? pathname.slice("/en".length) || "/" : pathname;

export function storedLanguage(): Language {
  return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "fi";
}

export function setStoredLanguage(lang: Language): void {
  localStorage.setItem(STORAGE_KEY, lang);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Nykyisen sivun kieli. */
export function useLanguage(): Language {
  const { pathname } = useLocation();
  const stored = useSyncExternalStore(subscribe, storedLanguage, () => "fi" as const);
  return isAdminPath(pathname) ? stored : languageOfPath(pathname);
}
