import type { Repositories, UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { PrismaClient } from "./generated/client.js";
import { PrismaBlogPostRepository } from "./repositories/PrismaBlogPostRepository.js";
import { PrismaServiceOfferingRepository } from "./repositories/PrismaServiceOfferingRepository.js";
import { PrismaAnnouncementRepository } from "./repositories/PrismaAnnouncementRepository.js";
import { PrismaRideOrderRepository } from "./repositories/PrismaRideOrderRepository.js";
import { PrismaNoteRepository } from "./repositories/PrismaNoteRepository.js";
import { PrismaLoginAttemptRepository } from "./repositories/PrismaLoginAttemptRepository.js";
import { PrismaRefreshTokenRepository } from "./repositories/PrismaRefreshTokenRepository.js";
import { PrismaShiftRepository } from "./repositories/PrismaShiftRepository.js";
import { PrismaUserRepository } from "./repositories/PrismaUserRepository.js";
import { PrismaVehicleRepository } from "./repositories/PrismaVehicleRepository.js";

/** Prisman oletus on 5 s. Ison kuvan käsittely ja toisen julkaisun odotus voivat kestää kauemmin. */
const TRANSACTION = { maxWait: 5_000, timeout: 30_000 };

/** Ajaa use casen työn yhdessä tietokantatransaktiossa (arkkitehtuuri.md, Kilpailutilanteet). */
export class PrismaUnitOfWork implements UnitOfWork {
  constructor(private readonly prisma: PrismaClient) {}

  async run<T>(work: (repos: Repositories) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(
      (tx) =>
        work({
          users: new PrismaUserRepository(tx),
          loginAttempts: new PrismaLoginAttemptRepository(tx),
          refreshTokens: new PrismaRefreshTokenRepository(tx),
          vehicles: new PrismaVehicleRepository(tx),
          shifts: new PrismaShiftRepository(tx),
          notes: new PrismaNoteRepository(tx),
          rideOrders: new PrismaRideOrderRepository(tx),
          announcements: new PrismaAnnouncementRepository(tx),
          services: new PrismaServiceOfferingRepository(tx),
          blogPosts: new PrismaBlogPostRepository(tx),
        }),
      TRANSACTION,
    );
  }
}
