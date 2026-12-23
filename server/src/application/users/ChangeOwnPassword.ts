import type { PasswordHasher } from "../../domain/ports/PasswordHasher.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { TokenService } from "../../domain/ports/TokenService.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import { Password } from "../../domain/users/Password.js";
import { issueSession, type AuthSession } from "../auth/issueSession.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { replacePassword } from "./replacePassword.js";
import { verifyCurrentPassword } from "./verifyCurrentPassword.js";

/** Nykyinen ja uusi salasana frontin tiivisteinä (K3b). */
export interface ChangeOwnPasswordCommand {
  currentUser: CurrentUser;
  currentPassword: string;
  newPassword: string;
}

/** Riippuvuudet konstruktorissa. */
export interface ChangeOwnPasswordDeps {
  unitOfWork: UnitOfWork;
  passwordHasher: PasswordHasher;
  tokenService: TokenService;
  clock: Clock;
  settings: Settings;
}

/**
 * Use case: oman salasanan vaihto (K6). Kaikki vanhat refresh-tokenit mitätöidään (J9),
 * ja käytössä oleva laite saa heti uudet tokenit (003 O5).
 */
export class ChangeOwnPassword {
  constructor(private readonly deps: ChangeOwnPasswordDeps) {}

  async execute(command: ChangeOwnPasswordCommand): Promise<Result<AuthSession>> {
    const { unitOfWork, passwordHasher, tokenService, clock, settings } = this.deps;
    const now = clock.now();

    const currentPassword = Password.create(command.currentPassword);
    if (!currentPassword.ok) return currentPassword;
    const newPassword = Password.create(command.newPassword);
    if (!newPassword.ok) return newPassword;

    return unitOfWork.run(async (repos) => {
      const user = await repos.users.findByIdForUpdate(command.currentUser.id);
      if (user === null || user.isDeleted) {
        return fail(ruleViolation("AUTH_REQUIRED", "Kirjautuminen vaaditaan.")); // K10
      }

      const verified = await verifyCurrentPassword({
        repos,
        user,
        password: currentPassword.value,
        passwordHasher,
        settings,
        now,
      });
      if (!verified.ok) return verified;

      const passwordHash = await passwordHasher.hash(newPassword.value);
      const replaced = await replacePassword(repos, user, passwordHash, now); // nollaa laskurin (A12)
      if (!replaced.ok) return replaced;
      return ok(await issueSession({ repos, user, tokenService, settings, now }));
    });
  }
}
