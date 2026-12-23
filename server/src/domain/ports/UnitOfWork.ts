import type { LoginAttemptRepository } from "./LoginAttemptRepository.js";
import type { RefreshTokenRepository } from "./RefreshTokenRepository.js";
import type { UserRepository } from "./UserRepository.js";
import type { VehicleRepository } from "./VehicleRepository.js";

/** Repositoriot, jotka ovat käytössä saman transaktion sisällä. */
export interface Repositories {
  users: UserRepository;
  loginAttempts: LoginAttemptRepository;
  refreshTokens: RefreshTokenRepository;
  vehicles: VehicleRepository;
}

/** Portti: yksi tietokantatransaktio (arkkitehtuuri.md, Konventiot). */
export interface UnitOfWork {
  run<T>(work: (repos: Repositories) => Promise<T>): Promise<T>;
}
