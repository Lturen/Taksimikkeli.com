import type { Email } from "../shared/Email.js";

/** Eston raja-arvot asetuksista (J2, kielto 7). */
export interface LockoutPolicy {
  maxFailedAttempts: number;
  lockoutMinutes: number;
}

/** Tallennettava tila. */
export interface LoginAttemptsProps {
  email: Email;
  failedCount: number;
  lockedUntil: Date | null;
}

/**
 * Entiteetti: yhden sähköpostin epäonnistuneet kirjautumisyritykset (J2).
 * Koskee myös sähköposteja, joita ei ole järjestelmässä (001 O5).
 * Tila lasketaan annetusta hetkestä; kelloa ei lueta (001 O9).
 */
export class LoginAttempts {
  private constructor(private props: LoginAttemptsProps) {}

  /** Uusi, tyhjä laskuri. */
  static start(email: Email): LoginAttempts {
    return new LoginAttempts({ email, failedCount: 0, lockedUntil: null });
  }

  /** Palauttaa tallennetun tilan sellaisenaan. */
  static restore(props: LoginAttemptsProps): LoginAttempts {
    return new LoginAttempts({ ...props });
  }

  get email(): Email {
    return this.props.email;
  }

  get lockedUntil(): Date | null {
    return this.props.lockedUntil;
  }

  /** Tila tallennusta varten. */
  toProps(): LoginAttemptsProps {
    return { ...this.props };
  }

  /** Epäonnistuneet yritykset hetkellä `now`. Päättynyt esto nollaa laskurin (001 O4). */
  failedCount(now: Date): number {
    return this.lockExpired(now) ? 0 : this.props.failedCount;
  }

  /** Onko sähköposti estetty hetkellä `now`. */
  isLocked(now: Date): boolean {
    return this.props.lockedUntil !== null && now < this.props.lockedUntil;
  }

  /** Montako sekuntia estoa on jäljellä, ylöspäin pyöristettynä; 0, jos ei estoa. */
  retryAfterSeconds(now: Date): number {
    if (!this.isLocked(now) || this.props.lockedUntil === null) return 0;
    return Math.ceil((this.props.lockedUntil.getTime() - now.getTime()) / 1000);
  }

  /**
   * Kirjaa epäonnistuneen yrityksen. Raja täyttyessä esto alkaa tästä hetkestä (001 O3).
   * Eston aikana kirjattu yritys ei pidennä estoa.
   */
  registerFailure(now: Date, policy: LockoutPolicy): void {
    if (this.isLocked(now)) return;
    if (this.lockExpired(now)) this.reset();

    const failedCount = this.props.failedCount + 1;
    const lockedUntil =
      failedCount >= policy.maxFailedAttempts
        ? new Date(now.getTime() + policy.lockoutMinutes * 60_000)
        : null;
    this.props = { ...this.props, failedCount, lockedUntil };
  }

  /** Nollaa laskurin ja eston onnistuneen kirjautumisen jälkeen (001 A7, O4). */
  reset(): void {
    this.props = { ...this.props, failedCount: 0, lockedUntil: null };
  }

  private lockExpired(now: Date): boolean {
    return this.props.lockedUntil !== null && now >= this.props.lockedUntil;
  }
}
