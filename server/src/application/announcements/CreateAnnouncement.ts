import { Announcement } from "../../domain/announcements/Announcement.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import type { LocalizedTextInput } from "../../domain/shared/LocalizedText.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import { startOfMinute } from "../../domain/shared/time.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { announcementLimits } from "./announcementRules.js";
import { toAnnouncementView, type AnnouncementView } from "./AnnouncementView.js";

/** Uusi ilmoitus. Ilman aikoja se näkyy heti ja kunnes poistetaan (008 O1). */
export interface CreateAnnouncementCommand {
  currentUser: CurrentUser;
  title: LocalizedTextInput;
  content: LocalizedTextInput;
  visibleFrom?: Date | null;
  visibleUntil?: Date | null;
}

/** Riippuvuudet konstruktorissa. */
export interface CreateAnnouncementDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
  settings: Settings;
}

/** Use case: SuperAdmin lisää ilmoituksen (I1–I3, I5). */
export class CreateAnnouncement {
  constructor(private readonly deps: CreateAnnouncementDeps) {}

  async execute(command: CreateAnnouncementCommand): Promise<Result<AnnouncementView>> {
    const { unitOfWork, clock, settings } = this.deps;
    const { currentUser, title, content, visibleUntil = null } = command;
    const allowed = requireSuperAdmin(currentUser);
    if (!allowed.ok) return allowed;
    const now = clock.now();
    const visibleFrom = command.visibleFrom ?? startOfMinute(now);

    return unitOfWork.run(async (repos) => {
      const announcement = Announcement.create(
        {
          id: repos.announcements.nextId(),
          authorId: currentUser.id,
          title,
          content,
          visibleFrom,
          visibleUntil,
        },
        announcementLimits(settings),
        now,
      );
      if (!announcement.ok) return announcement;
      const added = await repos.announcements.add(announcement.value);
      return added.ok ? ok(await toAnnouncementView(repos, announcement.value, now)) : added;
    });
  }
}
