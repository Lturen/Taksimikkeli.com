import { ruleViolation, type RuleViolation } from "../shared/RuleViolation.js";

/** Hylkäys: sähköposti on jo jollakin käyttäjällä, myös poistetulla (K1, A15). */
export function emailTaken(): RuleViolation {
  return ruleViolation("EMAIL_TAKEN", "Sähköposti on jo käytössä.");
}
