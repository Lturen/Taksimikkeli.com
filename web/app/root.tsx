import type { ReactNode } from "react";
import { Links, Meta, Outlet, Scripts, ScrollRestoration, useLocation } from "react-router";
import { SessionProvider } from "./auth/SessionContext";
import { PublicError } from "./components/PublicError";
import { LanguageProvider } from "./i18n/LanguageProvider";
import { languageOfPath } from "./i18n/language";
import { readConfig } from "./seo/config";
import "./theme/theme.css";

/** Sivulla näkyvät asetukset. Vain palvelin lukee ympäristömuuttujat. */
export const loader = () => readConfig();

/** HTML-runko. Kieli tulee osoitteesta jo palvelimella (010 A8, A9). */
export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <html lang={languageOfPath(pathname)} suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#101F28" />
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <SessionProvider>
      <LanguageProvider>
        <Outlet />
      </LanguageProvider>
    </SessionProvider>
  );
}

export function ErrorBoundary() {
  return (
    <LanguageProvider>
      <main>
        <PublicError />
      </main>
    </LanguageProvider>
  );
}
