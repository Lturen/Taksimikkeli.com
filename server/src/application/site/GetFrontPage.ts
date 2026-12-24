import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import type { Language } from "../../domain/shared/Language.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import {
  toPublicAnnouncementView,
  type PublicAnnouncementView,
} from "../announcements/AnnouncementView.js";
import { toPublicServiceView, type PublicServiceView } from "../services/ServiceView.js";
import { toFleetCards, type FleetCard } from "./GetFleet.js";

/** Etusivun tiedot. Muut tekstit ovat frontendissä (010 O13). */
export interface FrontPageView {
  announcements: PublicAnnouncementView[];
  services: PublicServiceView[];
  fleet: FleetCard[];
}

/** Riippuvuudet konstruktorissa. */
export interface GetFrontPageDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
  settings: Settings;
}

/** Use case: etusivu kenelle tahansa sivun kielellä (I4, P3, C7). */
export class GetFrontPage {
  constructor(private readonly deps: GetFrontPageDeps) {}

  async execute({ lang }: { lang: Language }): Promise<Result<FrontPageView>> {
    const { unitOfWork, clock, settings } = this.deps;
    const now = clock.now();
    return unitOfWork.run(async (repos) => {
      const announcements = await repos.announcements.listNewestFirst();
      const services = await repos.services.listInOrder();
      const vehicles = await repos.vehicles.listActive();
      return ok({
        announcements: announcements
          .filter((a) => a.isVisible(now))
          .slice(0, settings.announcementsOnHomePage)
          .map((a) => toPublicAnnouncementView(a, lang)),
        services: services.filter((s) => s.visible).map((s) => toPublicServiceView(s, lang)),
        fleet: toFleetCards(vehicles, lang),
      });
    });
  }
}
