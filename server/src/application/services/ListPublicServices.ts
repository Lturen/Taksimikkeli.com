import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Language } from "../../domain/shared/Language.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import { toPublicServiceView, type PublicServiceView } from "./ServiceView.js";

/** Riippuvuudet konstruktorissa. */
export interface ListPublicServicesDeps {
  unitOfWork: UnitOfWork;
}

/** Use case: näkyvissä olevat palvelut sivustolla ja navigaatiossa (P3, P6). */
export class ListPublicServices {
  constructor(private readonly deps: ListPublicServicesDeps) {}

  async execute({ lang }: { lang: Language }): Promise<Result<PublicServiceView[]>> {
    const services = await this.deps.unitOfWork.run((repos) => repos.services.listInOrder());
    return ok(services.filter((s) => s.visible).map((s) => toPublicServiceView(s, lang)));
  }
}
