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
 * Entiteetti: refresh-token. Speksi 001 tarvitsee vain luonnin kirjautuessa;
 * voimassaolo, rotaatio ja mitätöinti tulevat speksissä 002 (J5–J8).
 */
export class RefreshToken {
  private constructor(private readonly props: RefreshTokenProps) {}

  /** Uusi token, joka on voimassa `validForDays` päivää luonnista (J5). */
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
}
