import { fail, ok, type Result } from "../shared/Result.js";
import { ruleViolation } from "../shared/RuleViolation.js";

/** Tallennettava tila. Token on tallessa vain tiivisteenä (J5). */
export interface RefreshTokenProps {
  id: string;
  userId: string;
  tokenHash: string;
  createdAt: Date;
  expiresAt: Date;
  replacedAt: Date | null;
  revokedAt: Date | null;
}

/**
 * Entiteetti: refresh-token. Voimassaolo (J5) ja tilasiirtymät: korvaus uusimisessa (J6)
 * ja mitätöinti (J8). Tila lasketaan annetusta hetkestä (spec 002 O7).
 */
export class RefreshToken {
  private constructor(private props: RefreshTokenProps) {}

  /** Uusi token, joka on voimassa `validForDays` päivää luonnista (J5, spec 002 O2). */
  static create(input: {
    id: string;
    userId: string;
    tokenHash: string;
    now: Date;
    validForDays: number;
  }): RefreshToken {
    return new RefreshToken({
      id: input.id,
      userId: input.userId,
      tokenHash: input.tokenHash,
      createdAt: input.now,
      expiresAt: new Date(input.now.getTime() + input.validForDays * 24 * 60 * 60_000),
      replacedAt: null,
      revokedAt: null,
    });
  }

  /** Palauttaa tallennetun tokenin sellaisenaan. */
  static restore(props: RefreshTokenProps): RefreshToken {
    return new RefreshToken({ ...props });
  }

  /** Tila tallennusta varten. */
  toProps(): RefreshTokenProps {
    return { ...this.props };
  }

  /** Vanhentunut täsmälleen päättymishetkellä (spec 002 O1). */
  isExpired(now: Date): boolean {
    return now >= this.props.expiresAt;
  }

  /** Kelpaako token uusimiseen hetkellä `now`. */
  isUsable(now: Date): boolean {
    return !this.isReplaced && !this.isRevoked && !this.isExpired(now);
  }

  /** Merkitsee tokenin korvatuksi uusimisessa (J6). Vain käyttökelpoisen voi korvata. */
  markReplaced(now: Date): Result<void> {
    if (!this.isUsable(now)) {
      return fail(ruleViolation("AUTH_REQUIRED", "Kirjautuminen vaaditaan."));
    }
    this.props = { ...this.props, replacedAt: now };
    return ok(undefined);
  }

  /** Mitätöi tokenin (J8). Toistettu mitätöinti säilyttää ensimmäisen hetken (spec 002 O6). */
  revoke(now: Date): void {
    if (this.props.revokedAt !== null) return;
    this.props = { ...this.props, revokedAt: now };
  }

  get id(): string {
    return this.props.id;
  }
  get userId(): string {
    return this.props.userId;
  }
  get tokenHash(): string {
    return this.props.tokenHash;
  }
  get expiresAt(): Date {
    return this.props.expiresAt;
  }
  get replacedAt(): Date | null {
    return this.props.replacedAt;
  }
  get revokedAt(): Date | null {
    return this.props.revokedAt;
  }
  get isReplaced(): boolean {
    return this.props.replacedAt !== null;
  }
  get isRevoked(): boolean {
    return this.props.revokedAt !== null;
  }
}
