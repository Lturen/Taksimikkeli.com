import { data, redirect } from "react-router";
import { loginPath } from "./returnPath";
import { restoreSession } from "./session";

interface Options {
  url: URL;
  superAdminOnly?: boolean;
}

/**
 * Hallintasivun `clientLoader`: kirjautumaton ohjataan kirjautumiseen ennen kuin mitään haetaan
 * (010 H5). Tiedot palautetaan lupauksena, jotta sivu näyttää latauksen. Palvelin tarkistaa
 * oikeudet aina itse.
 */
export async function adminLoader<T>({ url, superAdminOnly }: Options, load: () => Promise<T>) {
  const user = await restoreSession();
  if (!user) throw redirect(loginPath(url.pathname + url.search));
  if (superAdminOnly && user.role !== "SuperAdmin") throw data(null, { status: 403 });
  const content = load();
  // Virhe näytetään sivulla. Tämä estää varoituksen, jos sivulta ehditään poistua.
  content.catch(() => undefined);
  return { content };
}
