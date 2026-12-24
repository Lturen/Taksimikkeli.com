/** Google Analytics 4 (A80). Skripti ladataan vasta suostumuksen jälkeen (kielto 12). */

type Flags = Record<string, unknown> & { dataLayer?: unknown[] };

const SCRIPT_ID = "ga4";
const flags = () => window as unknown as Flags;
const disableFlag = (measurementId: string) => `ga-disable-${measurementId}`;

export function startAnalytics(measurementId: string): void {
  if (!measurementId) return;
  flags()[disableFlag(measurementId)] = false;
  if (document.getElementById(SCRIPT_ID)) return;

  const dataLayer = (flags().dataLayer ??= []);
  // Googlen skripti lukee jonosta `arguments`-olioita, ei taulukoita.
  function gtag(..._args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  }
  gtag("js", new Date());
  gtag("config", measurementId);

  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.append(script);
}

/** Suostumus peruttiin: lähetys loppuu heti, ja tilastojen evästeet poistetaan (010 A13). */
export function stopAnalytics(measurementId: string): void {
  if (!measurementId) return;
  flags()[disableFlag(measurementId)] = true;
  const domain = location.hostname.replace(/^www\./, "");
  for (const cookie of document.cookie.split("; ")) {
    const name = cookie.split("=")[0] ?? "";
    if (!/^_ga(_|$)/.test(name)) continue;
    for (const scope of ["", `; Domain=${domain}`]) {
      document.cookie = `${name}=; Max-Age=0; Path=/${scope}`;
    }
  }
}
