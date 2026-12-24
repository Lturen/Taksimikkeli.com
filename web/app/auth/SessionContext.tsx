import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import {
  forgetSession,
  getServerSession,
  getSession,
  restoreSession,
  subscribe,
  type Session,
} from "./session";

const SessionContext = createContext<Session>({ status: "loading" });

/** Istunto koko sovellukselle. Palautus tehdään vasta selaimessa, ei palvelinpiirrossa. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(subscribe, getSession, getServerSession);
  useEffect(() => {
    // Julkinen sivu toimii, vaikka istuntoa ei saada palautettua.
    restoreSession().catch(() => undefined);
    return forgetSession;
  }, []);
  return <SessionContext value={session}>{children}</SessionContext>;
}

export const useSession = (): Session => useContext(SessionContext);

export function useIsSuperAdmin(): boolean {
  const session = useSession();
  return session.status === "signedIn" && session.user.role === "SuperAdmin";
}
