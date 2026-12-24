import { ruleViolation, type RuleViolation } from "../shared/RuleViolation.js";

/** Hylkäys: samanniminen palvelu on jo olemassa, näkyvissä tai piilotettuna (P4). */
export function serviceTitleTaken(): RuleViolation {
  return ruleViolation("SERVICE_TITLE_TAKEN", "Samanniminen palvelu on jo olemassa.");
}
