/** Frontendin asetukset, jotka näkyvät sivulla (asetukset.md, Frontendin asetukset). */
export interface SiteConfig {
  siteUrl: string;
  defaultOgImage: string;
  gaMeasurementId: string;
  consentMaxAgeDays: number;
}

/** Luetaan palvelimella; selain saa arvot `root`in loaderista. */
export function readConfig(): SiteConfig {
  const required = (name: string): string => {
    const value = process.env[name];
    if (!value) throw new Error(`Asetus puuttuu: ${name} (web/.env)`);
    return value;
  };
  return {
    siteUrl: required("PUBLIC_SITE_URL").replace(/\/$/, ""),
    defaultOgImage: required("DEFAULT_OG_IMAGE"),
    gaMeasurementId: process.env["GA_MEASUREMENT_ID"] ?? "",
    consentMaxAgeDays: Number(required("CONSENT_MAX_AGE_DAYS")),
  };
}
