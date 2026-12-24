import { onSessionLost, refreshSession, setAccessToken } from "../api/client";
import type { AuthResult, Me } from "../api/types";

/** Kirjautunut käyttäjä selaimessa. Sivun lataus palauttaa istunnon refresh-evästeellä (002). */

export type Session =
  | { status: "loading" }
  | { status: "signedOut"; byUser?: boolean }
  | { status: "signedIn"; user: Me };

const LOADING: Session = { status: "loading" };
let session: Session = LOADING;
let restoring: Promise<Me | null> | null = null;
const listeners = new Set<() => void>();

function update(next: Session): void {
  session = next;
  for (const listener of listeners) listener();
}

onSessionLost(() => update({ status: "signedOut" }));

export const getSession = (): Session => session;
export const getServerSession = (): Session => LOADING;

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function signIn(result: AuthResult): void {
  setAccessToken(result.accessToken);
  update({ status: "signedIn", user: result.user });
}

/** `byUser`: käyttäjä kirjautui itse ulos, eikä häntä ohjata takaisin kirjautumiseen. */
export function signOut(byUser = false): void {
  setAccessToken(null);
  update({ status: "signedOut", byUser });
}

export function updateUser(user: Me): void {
  update({ status: "signedIn", user });
}

/** Käyttäjä tai `null`. Istunto palautetaan evästeellä vain kerran sivun latausta kohden. */
export async function restoreSession(): Promise<Me | null> {
  if (session.status === "signedIn") return session.user;
  if (session.status === "signedOut") return null;
  restoring ??= refreshSession()
    .then((result) => {
      if (result) signIn(result);
      else signOut();
      return result?.user ?? null;
    })
    .finally(() => {
      restoring = null;
    });
  return restoring;
}

/** Unohtaa istunnon tästä sivusta (sovellus suljetaan). Eväste säilyy. */
export function forgetSession(): void {
  setAccessToken(null);
  session = LOADING;
  restoring = null;
}
