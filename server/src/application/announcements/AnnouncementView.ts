import type { Announcement, AnnouncementStatus } from "../../domain/announcements/Announcement.js";
import type { Repositories } from "../../domain/ports/UnitOfWork.js";
import type { Language } from "../../domain/shared/Language.js";
import type { LocalizedText, LocalizedValue } from "../../domain/shared/LocalizedText.js";
import { loadUserNames } from "../shared/userNames.js";

/** Ilmoitus hallinnassa. */
export interface AnnouncementView {
  id: string;
  title: LocalizedText;
  content: LocalizedText;
  visibleFrom: Date;
  visibleUntil: Date | null;
  status: AnnouncementStatus;
  authorName: string;
  createdAt: Date;
  editedAt: Date | null;
}

/** Ilmoitus sivustolla: ei aikoja eikä kirjoittajaa (008 O7, O9). */
export interface PublicAnnouncementView {
  title: LocalizedValue;
  content: LocalizedValue;
}

/** Näkymät hallintaan. */
export async function toAnnouncementViews(
  repos: Repositories,
  announcements: readonly Announcement[],
  now: Date,
): Promise<AnnouncementView[]> {
  const nameOf = await loadUserNames(
    repos.users,
    announcements.map((a) => a.authorId),
  );
  return announcements.map((a) => ({
    id: a.id,
    title: a.title,
    content: a.content,
    visibleFrom: a.visibleFrom,
    visibleUntil: a.visibleUntil,
    status: a.status(now),
    authorName: nameOf(a.authorId),
    createdAt: a.createdAt,
    editedAt: a.editedAt,
  }));
}

/** Näkymä yhdestä ilmoituksesta. */
export async function toAnnouncementView(
  repos: Repositories,
  announcement: Announcement,
  now: Date,
): Promise<AnnouncementView> {
  const [view] = await toAnnouncementViews(repos, [announcement], now);
  return view as AnnouncementView;
}

/** Näkymä sivustolle sivun kielellä (I1, 008 O8). */
export function toPublicAnnouncementView(
  announcement: Announcement,
  lang: Language,
): PublicAnnouncementView {
  return {
    title: announcement.title.inLanguage(lang),
    content: announcement.content.inLanguage(lang),
  };
}
