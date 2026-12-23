import type { Role } from "../../domain/users/Role.js";
import type { User } from "../../domain/users/User.js";

/** Käyttäjä hallinnan näkymässä, ilman salasanan tiivistettä (003 O4; rajapinta.md, User). */
export interface UserView {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
  /** Vain työntekijää voi muokata (K12) ja poistaa (K9). */
  canEdit: boolean;
  canDelete: boolean;
}

/** Muuttaa entiteetin näkymäksi. */
export function toUserView(user: User): UserView {
  const isEmployee = user.role === "Admin";
  return {
    id: user.id,
    name: user.name,
    email: user.email.value,
    role: user.role,
    createdAt: user.createdAt,
    canEdit: isEmployee,
    canDelete: isEmployee,
  };
}
