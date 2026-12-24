import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { AnnouncementInput } from "../../domain/announcements/Announcement.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { announcementLimits, announcementNotFound } from "./announcementRules.js";
import { toAnnouncementView, type AnnouncementView } from "./AnnouncementView.js";

/** Ilmoituksen uudet tiedot, kaikki kentät aina mukana (rajapinta.md). */
export interface UpdateAnnouncementCommand extends AnnouncementInput {
  currentUser: CurrentUser;
  announcementId: string;
}

/** Riippuvuudet konstruktorissa. */
export interface UpdateAnnouncementDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
  settings: Settings;
}

/** Use case: SuperAdmin muokkaa ilmoitusta, myös toisen kirjoittamaa (I3, I5). */
export class UpdateAnnouncement {
  constructor(private readonly deps: UpdateAnnouncementDeps) {}

  async execute(command: UpdateAnnouncementCommand): Promise<Result<AnnouncementView>> {
    const { unitOfWork, clock, settings } = this.deps;
    const { title, content, visibleFrom, visibleUntil } = command;
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;
    const now = clock.now();

    return unitOfWork.run(async (repos) => {
      const announcement = await repos.announcements.findByIdForUpdate(command.announcementId);
      if (announcement === null) return announcementNotFound();
      const updated = announcement.update(
        { title, content, visibleFrom, visibleUntil },
        announcementLimits(settings),
        now,
      );
      if (!updated.ok) return updated;
      const saved = await repos.announcements.save(announcement);
      return saved.ok ? ok(await toAnnouncementView(repos, announcement, now)) : saved;
    });
  }
}
