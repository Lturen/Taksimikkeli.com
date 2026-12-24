/** Kirjautumisen paluuosoite (009 O10). Vain hallinnan omat sivut kelpaavat. */

export const DEFAULT_ADMIN_PATH = "/hallinta";
const PARAMETER = "paluu";

export const loginPath = (returnTo: string): string =>
  `/kirjaudu?${new URLSearchParams({ [PARAMETER]: returnTo })}`;

export function returnPath(search: URLSearchParams): string {
  const wanted = search.get(PARAMETER);
  if (!wanted) return DEFAULT_ADMIN_PATH;
  const base = "http://taksimikkeli.invalid";
  const url = URL.canParse(wanted, base) ? new URL(wanted, base) : null;
  const isAdmin = url?.origin === base && /^\/hallinta(\/|$)/.test(url.pathname);
  return isAdmin ? url.pathname + url.search : DEFAULT_ADMIN_PATH;
}
