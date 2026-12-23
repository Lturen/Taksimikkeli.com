import { LoginAttempts } from "../../domain/auth/LoginAttempts.js";
import type { PasswordHasher } from "../../domain/ports/PasswordHasher.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { Repositories } from "../../domain/ports/UnitOfWork.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import type { Password } from "../../domain/users/Password.js";
import type { User } from "../../domain/users/User.js";
import { tooManyAttempts } from "../auth/tooManyAttempts.js";

/**
 * Tarkistaa nykyisen salasanan ennen oman salasanan (K6) tai sähköpostin (K13) vaihtoa.
 * Väärä salasana kasvattaa samaa laskuria kuin kirjautuminen (J2, 003 O11). Oikea ei vielä
 * nollaa sitä: kutsuja nollaa palautetun laskurin vasta, kun vaihto onnistuu.
 */
export async function verifyCurrentPassword(input: {
  repos: Repositories;
  user: User;
  password: Password;
  passwordHasher: PasswordHasher;
  settings: Settings;
  now: Date;
}): Promise<Result<LoginAttempts>> {
  const { repos, user, password, passwordHasher, settings, now } = input;
  const attempts =
    (await repos.loginAttempts.findByEmailForUpdate(user.email)) ?? LoginAttempts.start(user.email);
  if (attempts.isLocked(now)) return fail(tooManyAttempts(attempts, now)); // H20

  if (!(await passwordHasher.verify(password, user.passwordHash))) {
    attempts.registerFailure(now, {
      maxFailedAttempts: settings.loginMaxFailedAttempts,
      lockoutMinutes: settings.loginLockoutMinutes,
    });
    await repos.loginAttempts.save(attempts);
    return fail(ruleViolation("WRONG_CURRENT_PASSWORD", "Nykyinen salasana on väärin.")); // H12, H21
  }
  return ok(attempts);
}
