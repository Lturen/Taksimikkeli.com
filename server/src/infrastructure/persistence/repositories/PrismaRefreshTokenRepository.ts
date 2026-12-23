import { randomUUID } from "node:crypto";
import { RefreshToken } from "../../../domain/auth/RefreshToken.js";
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

  async findByHash(tokenHash: string): Promise<RefreshToken | null> {
    const row = await this.db.refreshToken.findUnique({ where: { tokenHash } });
    return row ? RefreshToken.restore(row) : null;
  }

  /** Ehdollinen päivitys: rinnakkaisista uusimisista vain yksi osuu riviin (J6, arkkitehtuuri.md). */
  async replace(token: RefreshToken): Promise<boolean> {
    const { count } = await this.db.refreshToken.updateMany({
      where: { id: token.id, replacedAt: null, revokedAt: null },
      data: { replacedAt: token.replacedAt },
    });
    return count === 1;
  }

  async save(token: RefreshToken): Promise<void> {
    const { id, replacedAt, revokedAt } = token.toProps();
    await this.db.refreshToken.update({ where: { id }, data: { replacedAt, revokedAt } });
  }

  async revokeAllForUser(userId: string, now: Date): Promise<void> {
    await this.db.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: now },
    });
  }
}
