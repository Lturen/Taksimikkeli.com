import type { Email } from "../shared/Email.js";
import { fail, ok, type Result } from "../shared/Result.js";
import { ruleViolation } from "../shared/RuleViolation.js";
import type { Role } from "./Role.js";

/** Käyttäjän kentät sellaisina kuin ne tallennetaan. */
export interface UserProps {
  id: string;
  name: string;
  email: Email;
  passwordHash: string;
  role: Role;
  createdAt: Date;
  deletedAt: Date | null;
}

/** Uuden käyttäjän tiedot. Rooli tulee use caselta (K7). */
export interface NewUser {
  id: string;
  name: string;
  email: Email;
  passwordHash: string;
  role: Role;
  now: Date;
}

/**
 * Entiteetti: käyttäjä. Poistettu käyttäjä säilyy rivinä, mutta ei voi kirjautua (A6, K10).
 */
export class User {
  private constructor(private props: UserProps) {}

  /** Luo uuden käyttäjän. Nimi on 1–`nameMaxLength` merkkiä välilyöntien poiston jälkeen (003 O3). */
  static create(input: NewUser, limits: { nameMaxLength: number }): Result<User> {
    const name = User.validateName(input.name, limits.nameMaxLength);
    if (!name.ok) return name;
    return ok(
      new User({
        id: input.id,
        name: name.value,
        email: input.email,
        passwordHash: input.passwordHash,
        role: input.role,
        createdAt: input.now,
        deletedAt: null,
      }),
    );
  }

  /** Palauttaa tallennetun käyttäjän tarkistamatta sääntöjä uudelleen. */
  static restore(props: UserProps): User {
    return new User({ ...props });
  }

  /** Tarkistaa ja siistii nimen (003 O3). Use case voi tarkistaa nimen ennen kallista tiivistystä. */
  static validateName(raw: string, maxLength: number): Result<string> {
    const name = raw.trim();
    if (name.length === 0) {
      return fail(
        ruleViolation("FIELD_INVALID", "Nimi on pakollinen.", {
          field: "name",
          reason: "required",
        }),
      );
    }
    if (name.length > maxLength) {
      return fail(
        ruleViolation("FIELD_INVALID", `Nimi on liian pitkä (enintään ${maxLength} merkkiä).`, {
          field: "name",
          reason: "tooLong",
          max: maxLength,
        }),
      );
    }
    return ok(name);
  }

  /** Tila tallennusta varten. */
  toProps(): UserProps {
    return { ...this.props };
  }

  /** Muuttaa nimen ja sähköpostin (K12). Virheellinen nimi hylätään, eikä mikään muutu. */
  updateDetails(
    input: { name: string; email: Email },
    limits: { nameMaxLength: number },
  ): Result<void> {
    const name = User.validateName(input.name, limits.nameMaxLength);
    if (!name.ok) return name;
    this.props = { ...this.props, name: name.value, email: input.email };
    return ok(undefined);
  }

  /** Vaihtaa sähköpostin (K13). */
  changeEmail(email: Email): void {
    this.props = { ...this.props, email };
  }

  /** Vaihtaa salasanan bcrypt-tiivisteen (K4–K6, K11). */
  changePasswordHash(passwordHash: string): void {
    this.props = { ...this.props, passwordHash };
  }

  /** Merkitsee poistetuksi (K8). Toistettu poisto säilyttää ensimmäisen hetken. */
  markDeleted(now: Date): void {
    if (this.isDeleted) return;
    this.props = { ...this.props, deletedAt: now };
  }

  get id(): string {
    return this.props.id;
  }
  get name(): string {
    return this.props.name;
  }
  get email(): Email {
    return this.props.email;
  }
  get passwordHash(): string {
    return this.props.passwordHash;
  }
  get role(): Role {
    return this.props.role;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
  get deletedAt(): Date | null {
    return this.props.deletedAt;
  }
  get isDeleted(): boolean {
    return this.props.deletedAt !== null;
  }
}
