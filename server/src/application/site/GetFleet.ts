import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Language } from "../../domain/shared/Language.js";
import type { LocalizedValue } from "../../domain/shared/LocalizedText.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { Vehicle } from "../../domain/vehicles/Vehicle.js";
import { byName } from "../shared/byName.js";
import { toImageView, type ImageView } from "../shared/images.js";

/** Kaluston kortti sivustolla: ei rekisterinumeroa, tilaa eikä tunnistetta (C7, rajapinta.md). */
export interface FleetCard {
  name: string;
  seats: number;
  taxiNumber: string;
  image: ImageView<LocalizedValue> | null;
}

/** Riippuvuudet konstruktorissa. */
export interface GetFleetDeps {
  unitOfWork: UnitOfWork;
}

/** Use case: sivuston kalusto. Huollossa oleva auto näkyy normaalisti, poistettu ei (C7, A64). */
export class GetFleet {
  constructor(private readonly deps: GetFleetDeps) {}

  async execute({ lang }: { lang: Language }): Promise<Result<FleetCard[]>> {
    const vehicles = await this.deps.unitOfWork.run((repos) => repos.vehicles.listActive());
    return ok(toFleetCards(vehicles, lang));
  }
}

/** Kaluston kortit nimen mukaan, kuvateksti sivun kielellä. */
export function toFleetCards(vehicles: readonly Vehicle[], lang: Language): FleetCard[] {
  return [...vehicles].sort(byName).map(({ name, seats, taxiNumber, image, imageAlt }) => ({
    name,
    seats,
    taxiNumber,
    image: toImageView(image, imageAlt?.inLanguage(lang) ?? null),
  }));
}
