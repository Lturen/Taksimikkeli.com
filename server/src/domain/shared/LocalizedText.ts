import type { Language } from "./Language.js";
import { fail, ok, type Result } from "./Result.js";
import { ruleViolation } from "./RuleViolation.js";
import { optionalText } from "./text.js";

/** Syötetty teksti kahdella kielellä. Puuttuva ja tyhjä tarkoittavat samaa. */
export interface LocalizedTextInput {
  fi: string;
  en?: string | null | undefined;
}

/** Teksti sivun kielellä. `lang` kertoo, kummalla kielellä se on (rajapinta.md, LocalizedValue). */
export interface LocalizedValue {
  text: string;
  lang: Language;
}

/** Arvo: teksti, jossa suomi on pakollinen ja englanti valinnainen (P1, I1, A19). */
export class LocalizedText {
  private constructor(
    readonly fi: string,
    readonly en: string | null,
  ) {}

  /** Poistaa välilyönnit päistä ja tarkistaa pituuden kummallakin kielellä. */
  static create(
    input: LocalizedTextInput,
    limits: { field: string; maxLength: number },
  ): Result<LocalizedText> {
    const { field, maxLength } = limits;
    const fi = optionalText(field, "Teksti", input.fi, maxLength);
    if (!fi.ok) return fi;
    if (fi.value === null) {
      return fail(
        ruleViolation("FINNISH_TEXT_REQUIRED", "Suomenkielinen teksti on pakollinen.", { field }),
      );
    }
    const en = optionalText(field, "Englanninkielinen teksti", input.en, maxLength);
    return en.ok ? ok(new LocalizedText(fi.value, en.value)) : en;
  }

  /** Palauttaa tallennetun tekstin tarkistamatta sääntöjä uudelleen. */
  static restore(input: { fi: string; en: string | null }): LocalizedText {
    return new LocalizedText(input.fi, input.en);
  }

  /** Teksti pyydetyllä kielellä, tai suomeksi, jos englanninkielinen puuttuu. */
  inLanguage(lang: Language): LocalizedValue {
    return lang === "en" && this.en !== null
      ? { text: this.en, lang: "en" }
      : { text: this.fi, lang: "fi" };
  }
}
