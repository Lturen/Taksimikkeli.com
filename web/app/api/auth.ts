import { apiFetch } from "./client";
import type { AuthResult, Me, Settings } from "./types";

/** Kirjautuminen ja oma tili (001–003). Salasanat annetaan tiivisteinä (K3b). */

export const login = (email: string, password: string) =>
  apiFetch<AuthResult>("/api/auth/login", { method: "POST", body: { email, password } });

export const logout = () => apiFetch<void>("/api/auth/logout", { method: "POST" });

export const changeOwnPassword = (currentPassword: string, newPassword: string) =>
  apiFetch<AuthResult>("/api/me/password", {
    method: "PUT",
    body: { currentPassword, newPassword },
  });

export const changeOwnEmail = (currentPassword: string, newEmail: string) =>
  apiFetch<Me>("/api/me/email", { method: "PUT", body: { currentPassword, newEmail } });

export const getSettings = () => apiFetch<Settings>("/api/settings");
