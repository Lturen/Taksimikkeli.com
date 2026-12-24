import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation, type RuleViolation } from "../../domain/shared/RuleViolation.js";
import type { CurrentUser } from "./CurrentUser.js";

/** Hylkää muut kuin SuperAdminin (K5, K12, K13). Rooli on luettu tietokannasta (J4). */
export function requireSuperAdmin(currentUser: CurrentUser): Result<void> {
  return currentUser.role === "SuperAdmin" ? ok(undefined) : fail(forbidden());
}

/** Hylkäys: kutsujalla ei ole oikeutta. */
export function forbidden(): RuleViolation {
  return ruleViolation("FORBIDDEN", "Sinulla ei ole oikeutta tähän toimintoon.");
}
