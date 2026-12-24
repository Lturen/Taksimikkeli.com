import type { AnnouncementLimits } from "../../domain/announcements/Announcement.js";
import type { Settings } from "../../domain/ports/Settings.js";
import { fail, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";

/** Ilmoituksen rajat asetuksista (asetukset.md). */
export function announcementLimits(settings: Settings): AnnouncementLimits {
  return {
    titleMaxLength: settings.announcementTitleMaxLength,
    contentMaxLength: settings.announcementContentMaxLength,
  };
}

/** Hylkäys: ilmoitusta ei ole (008 H7). */
export function announcementNotFound(): Result<never> {
  return fail(ruleViolation("ANNOUNCEMENT_NOT_FOUND", "Ilmoitusta ei löydy."));
}
