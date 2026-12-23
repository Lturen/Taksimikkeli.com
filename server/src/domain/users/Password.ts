import { fail, ok, type Result } from "../shared/Result.js";
import { ruleViolation } from "../shared/RuleViolation.js";

/** Frontin SHA-256-tiiviste: 64 heksamerkkiä pienillä kirjaimilla (rajapinta.md). */
const SHA256_HEX = /^[0-9a-f]{64}$/;

/**
 * Arvo: frontilta tullut salasanan tiiviste. Toteuttaa säännön K3b.
 * Elää vain pyynnön ajan; tallennetaan vain bcrypt-tiiviste (K4).
 * Arvoa ei siistitä (001 O7), eikä hylätty arvo näy virheessä (001 H6).
 */
export class Password {
  private constructor(readonly value: string) {}

  /** Luo arvon tai hylkää muodon koodilla `INVALID_REQUEST`. */
  static create(raw: string): Result<Password> {
    return SHA256_HEX.test(raw)
      ? ok(new Password(raw))
      : fail(ruleViolation("INVALID_REQUEST", "Virheellinen pyyntö."));
  }
}
