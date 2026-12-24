import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { loginPath } from "./returnPath";
import { useSession } from "./SessionContext";

/** Ohjaa kirjautumiseen, kun istunto päättyy sivun ollessa auki (ui.md, Istunto vanhentunut). */
export function RequireLogin({ children }: { children: ReactNode }) {
  const session = useSession();
  const { pathname, search } = useLocation();
  if (session.status === "signedOut") {
    return <Navigate to={session.byUser ? "/" : loginPath(pathname + search)} replace />;
  }
  return children;
}
