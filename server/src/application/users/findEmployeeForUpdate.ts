import type { Repositories } from "../../domain/ports/UnitOfWork.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import type { User } from "../../domain/users/User.js";

/**
 * Hakee työntekijän muutettavaksi. Tuntematon tai poistettu käyttäjä hylätään (003 H13),
 * samoin SuperAdmin, jota ei voi hallita sovelluksessa (K5, K9, K12).
 */
export async function findEmployeeForUpdate(
  repos: Repositories,
  userId: string,
): Promise<Result<User>> {
  const user = await repos.users.findByIdForUpdate(userId);
  if (user === null || user.isDeleted) {
    return fail(ruleViolation("USER_NOT_FOUND", "Käyttäjää ei löydy."));
  }
  if (user.role === "SuperAdmin") {
    return fail(
      ruleViolation("SUPERADMIN_PROTECTED", "SuperAdminia ei voi muokata tai poistaa täällä."),
    );
  }
  return ok(user);
}
