import type { TokenService } from "../../domain/ports/TokenService.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { ok, type Result } from "../../domain/shared/Result.js";

/** Uloskirjautumisen syöte: refresh-token evästeestä, jos sellainen on. */
export interface LogoutCommand {
  refreshToken: string | null;
}

/** Riippuvuudet konstruktorissa. */
export interface LogoutDeps {
  unitOfWork: UnitOfWork;
  tokenService: TokenService;
  clock: Clock;
}

/**
 * Use case: uloskirjautuminen (speksi 002). Mitätöi vain käytössä olevan refresh-tokenin (J8, O4)
 * ja onnistuu aina käyttäjän kannalta, myös vanhentuneella tai tuntemattomalla tokenilla (O6).
 */
export class Logout {
  constructor(private readonly deps: LogoutDeps) {}

  async execute(command: LogoutCommand): Promise<Result<void>> {
    const { unitOfWork, tokenService, clock } = this.deps;
    if (command.refreshToken === null || command.refreshToken === "") return ok(undefined);
    const tokenHash = tokenService.hashRefreshToken(command.refreshToken);
    const now = clock.now();

    await unitOfWork.run(async (repos) => {
      const token = await repos.refreshTokens.findByHash(tokenHash);
      if (token === null || token.isRevoked) return;
      token.revoke(now);
      await repos.refreshTokens.save(token);
    });
    return ok(undefined);
  }
}
