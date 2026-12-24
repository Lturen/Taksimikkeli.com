import type { StoredImage } from "../../domain/blog/Image.js";
import type { ImageStore } from "../../domain/ports/ImageStore.js";
import type { Logger } from "../../domain/ports/Logger.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { serviceTitleTaken } from "../../domain/services/serviceViolations.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { checkUpload, deleteImageFile, freeImageFileName, withNewImage } from "../shared/images.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { serviceLimits, serviceNotFound, type ServiceInput } from "./serviceRules.js";
import { toServiceView, type ServiceView } from "./ServiceView.js";

/** Palvelun uudet tiedot. Ilman kuvaa ja `removeImage`-valintaa nykyinen kuva säilyy. */
export interface UpdateServiceCommand extends ServiceInput {
  currentUser: CurrentUser;
  serviceId: string;
  removeImage?: boolean;
}

/** Riippuvuudet konstruktorissa. */
export interface UpdateServiceDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
  settings: Settings;
  imageStore: ImageStore;
  logger: Logger;
}

/** Use case: SuperAdmin muuttaa palvelua, piilottaa tai palauttaa sen (P2–P5, 007 A6). */
export class UpdateService {
  constructor(private readonly deps: UpdateServiceDeps) {}

  async execute(command: UpdateServiceCommand): Promise<Result<ServiceView>> {
    const { unitOfWork, clock, settings, imageStore } = this.deps;
    const { serviceId, title, description, visible } = command;
    const { image: bytes = null, imageAlt = null, removeImage = false } = command;
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;
    const now = clock.now();
    if (bytes !== null) {
      const uploadable = await checkUpload(imageStore, bytes, settings.imageMaxBytes);
      if (!uploadable.ok) return uploadable;
    }

    let replaced: string | null = null;
    const result = await withNewImage(this.deps, (store) =>
      unitOfWork.run(async ({ services }) => {
        const sameTitle = await services.findByFinnishTitle(title.fi.trim());
        const service = await services.findByIdForUpdate(serviceId);
        if (service === null) return serviceNotFound();
        if (sameTitle !== null && sameTitle.id !== service.id) return fail(serviceTitleTaken());

        const previous = service.image;
        let image: StoredImage | null = removeImage ? null : previous;
        if (bytes !== null) {
          const { slug, nextImageNumber } = service;
          const fileName = await freeImageFileName(services, "palvelut", slug, nextImageNumber);
          const stored = await store(fileName, bytes);
          if (!stored.ok) return stored;
          image = stored.value;
        }

        const updated = service.update(
          { title, description, visible, image, imageAlt },
          serviceLimits(settings),
          now,
        );
        if (!updated.ok) return updated;
        const saved = await services.save(service);
        if (!saved.ok) return saved;
        if (previous !== null && previous.fileName !== image?.fileName) {
          replaced = previous.fileName;
        }
        return ok(toServiceView(service));
      }),
    );
    // Vanha tiedosto vasta, kun muutos on tallessa (B7).
    if (result.ok) await deleteImageFile(this.deps, replaced);
    return result;
  }
}
