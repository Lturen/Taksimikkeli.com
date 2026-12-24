import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { toServiceView, type ServiceView } from "./ServiceView.js";

/** Kaikki palvelut uudessa järjestyksessä. */
export interface ReorderServicesCommand {
  currentUser: CurrentUser;
  serviceIds: string[];
}

/** Riippuvuudet konstruktorissa. */
export interface ReorderServicesDeps {
  unitOfWork: UnitOfWork;
}

/** Use case: SuperAdmin muuttaa järjestystä. Jokainen palvelu on listalla täsmälleen kerran (P3). */
export class ReorderServices {
  constructor(private readonly deps: ReorderServicesDeps) {}

  async execute({
    currentUser,
    serviceIds,
  }: ReorderServicesCommand): Promise<Result<ServiceView[]>> {
    const allowed = requireSuperAdmin(currentUser);
    if (!allowed.ok) return allowed;

    return this.deps.unitOfWork.run(async ({ services }) => {
      const byId = new Map((await services.listInOrderForUpdate()).map((s) => [s.id, s]));
      const ordered = [...new Set(serviceIds)].flatMap((id) => byId.get(id) ?? []);
      if (serviceIds.length !== byId.size || ordered.length !== byId.size) {
        return fail(
          ruleViolation("FIELD_INVALID", "Listalla on oltava jokainen palvelu kerran.", {
            field: "serviceIds",
            reason: "format",
          }),
        );
      }
      for (const [index, service] of ordered.entries()) {
        service.moveTo(index + 1);
        const saved = await services.save(service);
        if (!saved.ok) return saved;
      }
      return ok(ordered.map(toServiceView));
    });
  }
}
