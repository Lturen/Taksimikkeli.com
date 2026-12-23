import type { RefreshToken } from "../../../src/domain/auth/RefreshToken.js";
import type { RefreshTokenRepository } from "../../../src/domain/ports/RefreshTokenRepository.js";

/** Refresh-tokenit muistissa. Speksi 001 tarvitsee vain tallennuksen; muut metodit tulevat speksissä 002. */
export class InMemoryRefreshTokenRepository implements RefreshTokenRepository {
  private readonly tokens: RefreshToken[] = [];
  private sequence = 0;

  nextId(): string {
    this.sequence += 1;
    return `10000000-0000-4000-8000-${String(this.sequence).padStart(12, "0")}`;
  }

  async add(token: RefreshToken): Promise<void> {
    this.tokens.push(token);
  }

  /** Testin apu: kaikki tallennetut tokenit. */
  all(): RefreshToken[] {
    return [...this.tokens];
  }
}
