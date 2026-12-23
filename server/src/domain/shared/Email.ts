import { fail, ok, type Result } from "./Result.js";
import { ruleViolation } from "./RuleViolation.js";

/** Sähköpostin rajat asetuksista (EMAIL_MAX_LENGTH, kielto 7). */
export interface EmailLimits {
  maxLength: number;
}

/**
 * Arvo: sähköposti. Toteuttaa säännön K2 (muoto, A105) ja normalisoinnin
 * pienille kirjaimille (K1). Alusta ja lopusta poistetaan välilyönnit (001 O7).
 */
export class Email {
  private constructor(readonly value: string) {}

  /** Luo sähköpostin tai hylkää muodon koodilla `INVALID_EMAIL`. */
  static create(raw: string, limits: EmailLimits): Result<Email> {
    const value = raw.trim().toLowerCase();
    return Email.isValid(value, limits.maxLength) ? ok(new Email(value)) : fail(invalidEmail());
  }

  /** Palauttaa tallennetun sähköpostin tarkistamatta sitä uudelleen (rajan muutos ei koske vanhoja). */
  static restore(value: string): Email {
    return new Email(value);
  }

  /** Vertailu arvon perusteella (K1). */
  equals(other: Email): boolean {
    return this.value === other.value;
  }

  private static isValid(value: string, maxLength: number): boolean {
    const length = [...value].length;
    if (length === 0 || length > maxLength) return false;
    if (/\s/.test(value)) return false;

    const parts = value.split("@");
    if (parts.length !== 2) return false;
    const [local, domain] = parts;
    if (!local || !domain) return false;

    return domain.includes(".") && !domain.startsWith(".") && !domain.endsWith(".");
  }
}

function invalidEmail() {
  return ruleViolation("INVALID_EMAIL", "Sähköpostin muoto on virheellinen.");
}
