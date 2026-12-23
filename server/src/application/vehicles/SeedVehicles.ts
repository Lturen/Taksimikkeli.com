import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import { Vehicle, type VehicleDetails } from "../../domain/vehicles/Vehicle.js";
import { vehicleLimits } from "./vehicleLimits.js";

/** Alun autot. Paikkamäärät sekä Caddyn rekisteri- ja autonumero ovat paikkamerkkejä (A47, A57, A63). */
const INITIAL_VEHICLES: readonly VehicleDetails[] = [
  { name: "Mercedes-Benz E", registrationNumber: "LSK-149", taxiNumber: "12944", seats: 4 },
  { name: "Volkswagen Caddy Maxi", registrationNumber: "XXX-002", taxiNumber: "0", seats: 4 },
];

/** Riippuvuudet konstruktorissa. */
export interface SeedVehiclesDeps {
  unitOfWork: UnitOfWork;
  settings: Settings;
}

/**
 * Use case: alkutilanteen autot, `npx prisma db seed` (004 O1). Luo autot vain, kun niitä ei
 * ole yhtään, edes poistettua. Näin uusi ajo ei kumoa SuperAdminin korjauksia eikä poistoja.
 */
export class SeedVehicles {
  constructor(private readonly deps: SeedVehiclesDeps) {}

  async execute(): Promise<Result<{ created: number }>> {
    const { unitOfWork, settings } = this.deps;
    return unitOfWork.run(async ({ vehicles }) => {
      if (await vehicles.existsAny()) return ok({ created: 0 });

      for (const details of INITIAL_VEHICLES) {
        const vehicle = Vehicle.create(
          { id: vehicles.nextId(), ...details },
          vehicleLimits(settings),
        );
        if (!vehicle.ok) return vehicle;
        const added = await vehicles.add(vehicle.value);
        if (!added.ok) return added;
      }
      return ok({ created: INITIAL_VEHICLES.length });
    });
  }
}
