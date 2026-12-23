import { randomUUID } from "node:crypto";
import type { RefreshToken } from "../../../domain/auth/RefreshToken.js";
import type { RefreshTokenRepository } from "../../../domain/ports/RefreshTokenRepository.js";
import type { Prisma } from "../generated/client.js";

/** Refresh-tokenit PostgreSQL:ssä, vain tiivisteenä (J5). */
export class PrismaRefreshTokenRepository implements RefreshTokenRepository {
  constructor(private readonly db: Prisma.TransactionClient) {}

  nextId(): string {
    return randomUUID();
  }

  async add(token: RefreshToken): Promise<void> {
    await this.db.refreshToken.create({ data: token.toProps() });
  }
}
