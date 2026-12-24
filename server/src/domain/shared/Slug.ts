/** Tunnus otsikolle, jossa ei ole yhtään kelpaavaa merkkiä (A111). */
const FALLBACK = "sivu";

/** Arvo: sivun osoitetunnus, esim. `uusi-mersu-kalustoon` (P7, B12). */
export class Slug {
  private constructor(readonly value: string) {}

  /** Pienet kirjaimet, ä ja å → a, ö → o, muut merkit väliviivoiksi. */
  static fromTitle(title: string): Slug {
    const value = title
      .normalize("NFC")
      .toLowerCase()
      .replace(/[äå]/g, "a")
      .replace(/ö/g, "o")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    return new Slug(value === "" ? FALLBACK : value);
  }

  /** Tämä tunnus, tai ensimmäinen vapaa numeroitu (`-2`, `-3`, …), jos se on käytössä. */
  nextFree(taken: readonly string[]): Slug {
    if (!taken.includes(this.value)) return this;
    let number = 2;
    while (taken.includes(`${this.value}-${number}`)) number += 1;
    return new Slug(`${this.value}-${number}`);
  }
}
