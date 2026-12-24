/** Yrityksen tiedot yhdessä paikassa (asetukset.md) ja sama hakukoneelle JSON-LD:nä (A91). */

export const COMPANY = {
  name: "VO-LA Verner Oy",
  driver: "Mikko Muttilainen",
  phone: { href: "tel:+358405118663", text: "040 511 8663", international: "+358405118663" },
  kelaPhone: { href: "tel:0800415700", text: "0800 415 700" },
  email: "mikko@taksimikkeli.com",
  city: "Mikkeli",
} as const;

/** JSON-LD-olio. React Router muuntaa sen tekstiksi ja suojaa merkin `<` (kielto 11). */
export function taxiService(siteUrl: string, image: string) {
  return {
    "@context": "https://schema.org",
    "@type": "TaxiService",
    name: "Taksi Mikkeli",
    url: siteUrl,
    image,
    provider: {
      "@type": "LocalBusiness",
      name: COMPANY.name,
      telephone: COMPANY.phone.international,
      email: COMPANY.email,
      image,
      address: { "@type": "PostalAddress", addressLocality: COMPANY.city, addressCountry: "FI" },
    },
    areaServed: { "@type": "City", name: COMPANY.city },
  };
}
