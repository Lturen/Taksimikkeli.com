import type { Settings } from "../../domain/ports/Settings.js";
import type { VehicleLimits } from "../../domain/vehicles/Vehicle.js";

/** Auton tietojen rajat asetuksista (C2, B9, asetukset.md). */
export function vehicleLimits(settings: Settings): VehicleLimits {
  return {
    nameMaxLength: settings.vehicleNameMaxLength,
    registrationNumberMaxLength: settings.registrationNumberMaxLength,
    taxiNumberMaxLength: settings.taxiNumberMaxLength,
    maxSeats: settings.maxSeats,
    imageAltMaxLength: settings.imageAltMaxLength,
  };
}
