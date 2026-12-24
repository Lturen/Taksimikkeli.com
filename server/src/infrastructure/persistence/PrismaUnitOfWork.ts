import type { Repositories, UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { PrismaClient } from "./generated/client.js";
import { PrismaLoginAttemptRepository } from "./repositories/PrismaLoginAttemptRepository.js";
import { PrismaRefreshTokenRepository } from "./repositories/PrismaRefreshTokenRepository.js";
import { PrismaShiftRepository } from "./repositories/PrismaShiftRepository.js";
import { PrismaUserRepository } from "./repositories/PrismaUserRepository.js";
import { PrismaVehicleRepository } from "./repositories/PrismaVehicleRepository.js";

/** Ajaa use casen työn yhdessä tietokantatransaktiossa (arkkitehtuuri.md, Kilpailutilanteet). */
export class PrismaUnitOfWork implements UnitOfWork {
  constructor(private readonly prisma: PrismaClient) {}

  async run<T>(work: (repos: Repositories) => Promise<T>): Promise<T> {
    return this.prisma.$transaction((tx) =>
      work({
        users: new PrismaUserRepository(tx),
        loginAttempts: new PrismaLoginAttemptRepository(tx),
        refreshTokens: new PrismaRefreshTokenRepository(tx),
        vehicles: new PrismaVehicleRepository(tx),
        shifts: new PrismaShiftRepository(tx),
      }),
    );
  }
}
