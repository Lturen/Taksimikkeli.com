import type { Repositories } from "../../domain/ports/UnitOfWork.js";
import type { Vehicle, VehicleDetails } from "../../domain/vehicles/Vehicle.js";
import type { VehicleStatus } from "../../domain/vehicles/VehicleStatus.js";
import { groupNoteViews, type NoteView } from "../notes/NoteView.js";
import type { CurrentUser } from "../shared/CurrentUser.js";

/** Auto hallinnan näkymässä (004 A7; rajapinta.md, Vehicle). */
export interface VehicleView extends VehicleDetails {
  id: string;
  status: VehicleStatus;
  /** Autoon liitetyt muistiinpanot, uusin ensin (011 O4, A94). */
  notes: NoteView[];
}

/** Näkymät autoista annetussa järjestyksessä. */
export async function toVehicleViews(
  repos: Repositories,
  vehicles: readonly Vehicle[],
  currentUser: CurrentUser,
): Promise<VehicleView[]> {
  const notes = await groupNoteViews(
    repos,
    await repos.notes.listForVehicles(vehicles.map((v) => v.id)),
    currentUser,
    (note) => note.vehicleId,
  );
  return vehicles.map((vehicle) => ({
    id: vehicle.id,
    name: vehicle.name,
    registrationNumber: vehicle.registrationNumber,
    taxiNumber: vehicle.taxiNumber,
    seats: vehicle.seats,
    status: vehicle.status,
    notes: notes.get(vehicle.id) ?? [],
  }));
}

/** Näkymä yhdestä autosta. */
export async function toVehicleView(
  repos: Repositories,
  vehicle: Vehicle,
  currentUser: CurrentUser,
): Promise<VehicleView> {
  const [view] = await toVehicleViews(repos, [vehicle], currentUser);
  return view as VehicleView;
}
