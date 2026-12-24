import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { announcementNotFound } from "./announcementRules.js";

/** Riippuvuudet konstruktorissa. */
export interface DeleteAnnouncementDeps {
  unitOfWork: UnitOfWork;
}

/** Use case: SuperAdmin poistaa ilmoituksen lopullisesti (I3, 008 O6). */
export class DeleteAnnouncement {
  constructor(private readonly deps: DeleteAnnouncementDeps) {}

  async execute(command: {
    currentUser: CurrentUser;
    announcementId: string;
  }): Promise<Result<void>> {
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;
    return this.deps.unitOfWork.run(async ({ announcements }) => {
      const announcement = await announcements.findByIdForUpdate(command.announcementId);
      if (announcement === null) return announcementNotFound();
      await announcements.delete(announcement.id);
      return ok(undefined);
    });
  }
}
