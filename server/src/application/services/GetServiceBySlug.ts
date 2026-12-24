import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Language } from "../../domain/shared/Language.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import { serviceNotFound } from "./serviceRules.js";
import { toPublicServiceView, type PublicServiceView } from "./ServiceView.js";

/** Riippuvuudet konstruktorissa. */
export interface GetServiceBySlugDeps {
  unitOfWork: UnitOfWork;
}

/** Use case: palvelun oma sivu. Piilotettu on kävijälle sama kuin puuttuva (P6, 007 H10). */
export class GetServiceBySlug {
  constructor(private readonly deps: GetServiceBySlugDeps) {}

  async execute(command: { slug: string; lang: Language }): Promise<Result<PublicServiceView>> {
    const service = await this.deps.unitOfWork.run((repos) =>
      repos.services.findBySlug(command.slug),
    );
    if (service === null || !service.visible) return serviceNotFound();
    return ok(toPublicServiceView(service, command.lang));
  }
}
