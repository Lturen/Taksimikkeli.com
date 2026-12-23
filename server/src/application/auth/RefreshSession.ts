import type { Settings } from "../../domain/ports/Settings.js";
import type { TokenService } from "../../domain/ports/TokenService.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import { issueSession, type AuthSession } from "./issueSession.js";

/** Uusimisen syöte: refresh-token evästeestä, jos sellainen on. */
export interface RefreshSessionCommand {
  refreshToken: string | null;
}

/** Riippuvuudet konstruktorissa. */
export interface RefreshSessionDeps {
  unitOfWork: UnitOfWork;
  tokenService: TokenService;
  clock: Clock;
  settings: Settings;
}

const authRequired = () => ruleViolation("AUTH_REQUIRED", "Kirjautuminen vaaditaan.");

/**
 * Use case: tokenien uusiminen (speksi 002). Toteuttaa säännöt J5, J6, J7 ja K10.
 * Korvatun tokenin uudelleenkäyttö mitätöi käyttäjän kaikki tokenit (J7).
 * Uloskirjautumisessa tai salasanan vaihdossa mitätöity token vain hylätään (A27).
 */
export class RefreshSession {
  constructor(private readonly deps: RefreshSessionDeps) {}

  async execute(command: RefreshSessionCommand): Promise<Result<AuthSession>> {
    const { unitOfWork, tokenService, clock, settings } = this.deps;
    const now = clock.now();
    if (command.refreshToken === null || command.refreshToken === "") return fail(authRequired());
    const tokenHash = tokenService.hashRefreshToken(command.refreshToken);

    return unitOfWork.run(async (repos) => {
      const token = await repos.refreshTokens.findByHash(tokenHash);
      if (token === null) return fail(authRequired()); // H5

      if (token.isReplaced) {
        await repos.refreshTokens.revokeAllForUser(token.userId, now); // H6, J7
        return fail(authRequired());
      }

      const user = await repos.users.findById(token.userId);
      if (user === null || user.isDeleted) return fail(authRequired()); // H9, K10

      const replaced = token.markReplaced(now); // H4 vanhentunut, H7 ja H10 mitätöity
      if (!replaced.ok) return replaced;

      if (!(await repos.refreshTokens.replace(token))) {
        await repos.refreshTokens.revokeAllForUser(token.userId, now); // H11: toinen ehti ensin
        return fail(authRequired());
      }

      return ok(await issueSession({ repos, user, tokenService, settings, now }));
    });
  }
}
