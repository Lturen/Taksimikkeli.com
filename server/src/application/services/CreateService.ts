import type { StoredImage } from "../../domain/blog/Image.js";
import type { ImageStore } from "../../domain/ports/ImageStore.js";
import type { Logger } from "../../domain/ports/Logger.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ServiceOffering } from "../../domain/services/ServiceOffering.js";
import { serviceTitleTaken } from "../../domain/services/serviceViolations.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { Slug } from "../../domain/shared/Slug.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { checkUpload, freeImageFileName, withNewImage } from "../shared/images.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { serviceLimits, type ServiceInput } from "./serviceRules.js";
import { toServiceView, type ServiceView } from "./ServiceView.js";

/** Uusi palvelu. */
export interface CreateServiceCommand extends ServiceInput {
  currentUser: CurrentUser;
}

/** Riippuvuudet konstruktorissa. */
export interface CreateServiceDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
  settings: Settings;
  imageStore: ImageStore;
  logger: Logger;
}

/** Use case: SuperAdmin lisää palvelun listan viimeiseksi (P2, P4, P5, P7, 007 O1). */
export class CreateService {
  constructor(private readonly deps: CreateServiceDeps) {}

  async execute(command: CreateServiceCommand): Promise<Result<ServiceView>> {
    const { unitOfWork, clock, settings, imageStore } = this.deps;
    const { title, description, visible, image: bytes = null, imageAlt = null } = command;
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;
    const now = clock.now();
    if (bytes !== null) {
      const uploadable = await checkUpload(imageStore, bytes, settings.imageMaxBytes);
      if (!uploadable.ok) return uploadable;
    }

    return withNewImage(this.deps, (store) =>
      unitOfWork.run(async ({ services }) => {
        const finnishTitle = title.fi.trim();
        if ((await services.findByFinnishTitle(finnishTitle)) !== null) {
          return fail(serviceTitleTaken());
        }
        const wanted = Slug.fromTitle(finnishTitle);
        const slug = wanted.nextFree(await services.listSlugsStartingWith(wanted.value)).value;
        const last = (await services.listInOrder()).at(-1);

        let image: StoredImage | null = null;
        if (bytes !== null) {
          const fileName = await freeImageFileName(services, "palvelut", slug, 1);
          const stored = await store(fileName, bytes);
          if (!stored.ok) return stored;
          image = stored.value;
        }

        const service = ServiceOffering.create(
          {
            id: services.nextId(),
            slug,
            position: (last?.position ?? 0) + 1,
            title,
            description,
            visible,
            image,
            imageAlt,
          },
          serviceLimits(settings),
          now,
        );
        if (!service.ok) return service;
        const added = await services.add(service.value);
        return added.ok ? ok(toServiceView(service.value)) : added;
      }),
    );
  }
}
