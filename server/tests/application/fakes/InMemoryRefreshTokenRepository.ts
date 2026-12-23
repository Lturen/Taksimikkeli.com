import { RefreshToken, type RefreshTokenProps } from "../../../src/domain/auth/RefreshToken.js";
import type { RefreshTokenRepository } from "../../../src/domain/ports/RefreshTokenRepository.js";

/**
 * Refresh-tokenit muistissa. Tila tallennetaan kopioina kuten tietokantaan, jotta
 * entiteetin muutos ei näy repositoriossa ennen tallennusta (J6:n ehdollinen korvaus).
 */
export class InMemoryRefreshTokenRepository implements RefreshTokenRepository {
  private readonly rows = new Map<string, RefreshTokenProps>();
  private sequence = 0;

  nextId(): string {
    this.sequence += 1;
    return `10000000-0000-4000-8000-${String(this.sequence).padStart(12, "0")}`;
  }

  async add(token: RefreshToken): Promise<void> {
    this.rows.set(token.id, token.toProps());
  }

  async findByHash(tokenHash: string): Promise<RefreshToken | null> {
    for (const row of this.rows.values()) {
      if (row.tokenHash === tokenHash) return RefreshToken.restore(row);
    }
    return null;
  }

  async replace(token: RefreshToken): Promise<boolean> {
    const row = this.rows.get(token.id);
    if (!row || row.replacedAt !== null || row.revokedAt !== null) return false;
    this.rows.set(token.id, { ...row, replacedAt: token.replacedAt });
    return true;
  }

  async save(token: RefreshToken): Promise<void> {
    this.rows.set(token.id, token.toProps());
  }

  async revokeAllForUser(userId: string, now: Date): Promise<void> {
    for (const [id, row] of this.rows) {
      if (row.userId === userId && row.revokedAt === null)
        this.rows.set(id, { ...row, revokedAt: now });
    }
  }

  /** Testin apu: kaikki tallennetut tokenit. */
  all(): RefreshToken[] {
    return [...this.rows.values()].map((row) => RefreshToken.restore(row));
  }
}
