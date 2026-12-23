import { ruleViolation, type RuleViolation } from "../shared/RuleViolation.js";

/** Hylkäys: rekisterinumero on jo toisella autolla, jota ei ole poistettu (C3). */
export function registrationNumberTaken(): RuleViolation {
  return ruleViolation("REGISTRATION_NUMBER_TAKEN", "Rekisterinumero on jo käytössä.");
}

/** Hylkäys: autonumero on jo toisella autolla, jota ei ole poistettu (C3). */
export function taxiNumberTaken(): RuleViolation {
  return ruleViolation("TAXI_NUMBER_TAKEN", "Autonumero on jo käytössä.");
}
