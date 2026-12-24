import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { toAnnouncementViews, type AnnouncementView } from "./AnnouncementView.js";

/** Riippuvuudet konstruktorissa. */
export interface ListAnnouncementsDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
}

/** Use case: hallintalista SuperAdminille, myös tulevat ja vanhentuneet (008 A8, O6). */
export class ListAnnouncements {
  constructor(private readonly deps: ListAnnouncementsDeps) {}

  async execute(command: { currentUser: CurrentUser }): Promise<Result<AnnouncementView[]>> {
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;
    const now = this.deps.clock.now();
    return this.deps.unitOfWork.run(async (repos) =>
      ok(await toAnnouncementViews(repos, await repos.announcements.listNewestFirst(), now)),
    );
  }
}
