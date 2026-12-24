import type { StoredImage } from "../../domain/blog/Image.js";
import type { VehicleRepository } from "../../domain/ports/VehicleRepository.js";
import type { LocalizedTextInput } from "../../domain/shared/LocalizedText.js";
import type { Result } from "../../domain/shared/Result.js";
import type { Vehicle, VehicleDetails, VehicleLimits } from "../../domain/vehicles/Vehicle.js";
import { freeImageFileName, type StoreImage } from "../shared/images.js";

/** Auton syötetyt tiedot lisättäessä ja muokattaessa. */
export interface VehicleInput extends VehicleDetails {
  imageAlt?: LocalizedTextInput | null;
  /** Uusi kuvatiedosto sellaisena kuin se lähetettiin. */
  image?: Uint8Array | null;
}

/**
 * Tallentaa uuden kuvan, poistaa nykyisen tai säilyttää sen (C8, B7, B11). Kutsutaan vasta, kun
 * auton muut tiedot on tarkistettu. Vanhan tiedoston poistaa kutsuja, kun muutos on tallessa.
 */
export async function applyImage(
  vehicle: Vehicle,
  input: { image?: Uint8Array | null; imageAlt?: LocalizedTextInput | null; removeImage?: boolean },
  deps: { vehicles: VehicleRepository; store: StoreImage; limits: VehicleLimits },
): Promise<Result<void>> {
  let image: StoredImage | null = input.removeImage ? null : vehicle.image;
  if (input.image) {
    const { imageSlug, nextImageNumber } = vehicle;
    const fileName = await freeImageFileName(deps.vehicles, "autot", imageSlug, nextImageNumber);
    const stored = await deps.store(fileName, input.image);
    if (!stored.ok) return stored;
    image = stored.value;
  }
  return vehicle.changeImage({ image, imageAlt: input.imageAlt ?? null }, deps.limits);
}
