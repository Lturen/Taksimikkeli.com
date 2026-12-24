import { apiFetch, query } from "./client";
import type { Note, Page } from "./types";

/** Muistiinpanot (011). */

export interface NoteInput {
  content: string;
  vehicleId?: string;
  shiftId?: string;
  date?: string;
}

export interface NoteFilter {
  page?: string | null;
  vehicleId?: string | null;
  from?: string | null;
  to?: string | null;
}

export const listNotes = (filter: NoteFilter) =>
  apiFetch<Page<Note>>(`/api/notes${query({ ...filter })}`);

export const createNote = (body: NoteInput) =>
  apiFetch<Note>("/api/notes", { method: "POST", body });

export const updateNote = (id: string, body: NoteInput) =>
  apiFetch<Note>(`/api/notes/${id}`, { method: "PUT", body });

export const deleteNote = (id: string) => apiFetch<void>(`/api/notes/${id}`, { method: "DELETE" });
