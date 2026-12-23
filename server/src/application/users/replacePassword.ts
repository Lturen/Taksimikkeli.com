import type { Repositories } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { User } from "../../domain/users/User.js";

/**
 * Tallentaa uuden salasanan tiivisteen, mitätöi käyttäjän kaikki refresh-tokenit (J9)
 * ja poistaa kirjautumisen eston (J10). Ajetaan use casen transaktiossa.
 */
export async function replacePassword(
  repos: Repositories,
  user: User,
  passwordHash: string,
  now: Date,
): Promise<Result<void>> {
  user.changePasswordHash(passwordHash);
  const saved = await repos.users.save(user);
  if (!saved.ok) return saved;

  await repos.refreshTokens.revokeAllForUser(user.id, now);
  const attempts = await repos.loginAttempts.findByEmailForUpdate(user.email);
  if (attempts !== null) {
    attempts.reset();
    await repos.loginAttempts.save(attempts);
  }
  return ok(undefined);
}
