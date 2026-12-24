import { apiFetch } from "./client";
import type { User } from "./types";

/** Käyttäjien hallinta (003). */

export const listUsers = () => apiFetch<User[]>("/api/users");

export const createUser = (body: { name: string; email: string; password: string }) =>
  apiFetch<User>("/api/users", { method: "POST", body });

export const updateUser = (id: string, body: { name: string; email: string }) =>
  apiFetch<User>(`/api/users/${id}`, { method: "PUT", body });

export const deleteUser = (id: string) => apiFetch<void>(`/api/users/${id}`, { method: "DELETE" });

export const setUserPassword = (id: string, newPassword: string) =>
  apiFetch<void>(`/api/users/${id}/password`, { method: "PUT", body: { newPassword } });
