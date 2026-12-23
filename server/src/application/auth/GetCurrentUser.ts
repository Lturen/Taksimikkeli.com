import type { TokenService } from "../../domain/ports/TokenService.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { toCurrentUser } from "./issueSession.js";

/** Syöte: access-token Authorization-otsikosta, jos sellainen on. */
export interface GetCurrentUserCommand {
  accessToken: string | null;
}

/** Riippuvuudet konstruktorissa. */
export interface GetCurrentUserDeps {
  unitOfWork: UnitOfWork;
  tokenService: TokenService;
  clock: Clock;
}

const authRequired = () => ruleViolation("AUTH_REQUIRED", "Kirjautuminen vaaditaan.");

/**
 * Use case: suojatun pyynnön kutsuja (J3, J4, K10). Token kertoo vain, kuka kutsuja on;
 * käyttäjä, rooli ja poistotila luetaan tietokannasta jokaisella pyynnöllä (kielto 8).
 */
export class GetCurrentUser {
  constructor(private readonly deps: GetCurrentUserDeps) {}

  async execute(command: GetCurrentUserCommand): Promise<Result<CurrentUser>> {
    const { unitOfWork, tokenService, clock } = this.deps;
    if (command.accessToken === null || command.accessToken === "") return fail(authRequired()); // H1

    const check = tokenService.verifyAccessToken(command.accessToken, clock.now());
    if (!check.ok) {
      return check.reason === "expired"
        ? fail(ruleViolation("TOKEN_EXPIRED", "Istunto on vanhentunut.")) // H3
        : fail(authRequired()); // H2
    }

    const user = await unitOfWork.run((repos) => repos.users.findById(check.userId));
    if (user === null || user.isDeleted) return fail(authRequired()); // H8, K10
    return ok(toCurrentUser(user));
  }
}
