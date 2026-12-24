import { apiFetch } from "./client";
import type { Announcement, LocalizedText } from "./types";

/** Ilmoitusten hallinta (008). */

export interface AnnouncementInput {
  title: LocalizedText;
  content: LocalizedText;
  visibleFrom: string;
  /** `null` = näkyy, kunnes poistetaan. */
  visibleUntil: string | null;
}

export const listAnnouncements = () => apiFetch<Announcement[]>("/api/announcements");

export const createAnnouncement = (body: AnnouncementInput) =>
  apiFetch<Announcement>("/api/announcements", { method: "POST", body });

export const updateAnnouncement = (id: string, body: AnnouncementInput) =>
  apiFetch<Announcement>(`/api/announcements/${id}`, { method: "PUT", body });

export const deleteAnnouncement = (id: string) =>
  apiFetch<void>(`/api/announcements/${id}`, { method: "DELETE" });
