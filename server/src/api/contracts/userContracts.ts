import { z } from "zod";
import type { UserView } from "../../application/users/UserView.js";
import { formatDateTime } from "./dateTime.js";

/** POST /api/users. Ylimääräiset kentät, kuten `role`, jätetään pois (K7, 003 H9). */
export const createUserRequestSchema = z.object({
  name: z.string(),
  email: z.string(),
  password: z.string(),
});

/** PUT /api/users/{id} */
export const updateUserRequestSchema = z.object({ name: z.string(), email: z.string() });

/** PUT /api/users/{id}/password */
export const setPasswordRequestSchema = z.object({ newPassword: z.string() });

/** PUT /api/me/password */
export const changePasswordRequestSchema = z.object({
  currentPassword: z.string(),
  newPassword: z.string(),
});

/** PUT /api/me/email */
export const changeEmailRequestSchema = z.object({
  currentPassword: z.string(),
  newEmail: z.string(),
});

/** User (rajapinta.md). */
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: "SuperAdmin" | "Admin";
  createdAt: string;
  canEdit: boolean;
  canDelete: boolean;
}

/** Muuttaa use casen näkymän vastauksen muotoon. */
export function toUserResponse(user: UserView, timeZone: string): UserResponse {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: formatDateTime(user.createdAt, timeZone),
    canEdit: user.canEdit,
    canDelete: user.canDelete,
  };
}
