import type { Repositories, UnitOfWork } from "../../../src/domain/ports/UnitOfWork.js";
import { InMemoryLoginAttemptRepository } from "./InMemoryLoginAttemptRepository.js";
import { InMemoryRefreshTokenRepository } from "./InMemoryRefreshTokenRepository.js";
import { InMemoryUserRepository } from "./InMemoryUserRepository.js";
import { InMemoryVehicleRepository } from "./InMemoryVehicleRepository.js";

/**
 * Transaktio muistissa: antaa samat repositoriot jokaiselle kutsulle.
 * Peruutusta ei tarvita, koska use case ei kirjoita mitään ennen kuin säännöt ovat läpi.
 * Kilpailutilanteet testataan API-tasolla oikeaa tietokantaa vasten (arkkitehtuuri.md, Testit).
 */
export class InMemoryUnitOfWork implements UnitOfWork {
  readonly users = new InMemoryUserRepository();
  readonly loginAttempts = new InMemoryLoginAttemptRepository();
  readonly refreshTokens = new InMemoryRefreshTokenRepository();
  readonly vehicles = new InMemoryVehicleRepository();

  async run<T>(work: (repos: Repositories) => Promise<T>): Promise<T> {
    return work({
      users: this.users,
      loginAttempts: this.loginAttempts,
      refreshTokens: this.refreshTokens,
      vehicles: this.vehicles,
    });
  }
}
