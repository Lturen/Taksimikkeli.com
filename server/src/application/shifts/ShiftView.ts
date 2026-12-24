import type { Repositories } from "../../domain/ports/UnitOfWork.js";
import type { Shift } from "../../domain/shifts/Shift.js";
import type { VehicleStatus } from "../../domain/vehicles/VehicleStatus.js";
import { groupNoteViews, type NoteView } from "../notes/NoteView.js";
import type { CurrentUser } from "../shared/CurrentUser.js";

/** Vuoro kalenterissa: nimet, varoitus huollosta ja kutsujan oikeudet valmiiksi laskettuina. */
export interface ShiftView {
  id: string;
  driver: { id: string; name: string };
  vehicle: {
    id: string;
    name: string;
    taxiNumber: string;
    status: VehicleStatus;
    isDeleted: boolean;
  };
  startsAt: Date;
  endsAt: Date;
  info: string | null;
  createdByName: string;
  /** Vuoroon liitetyt muistiinpanot, uusin ensin (011 O4). */
  notes: NoteView[];
  /** Tuleva vuoro, jonka auto on Huollossa (C4). */
  vehicleInService: boolean;
  canEdit: boolean;
  canEditEndOnly: boolean;
  canDelete: boolean;
}

/** Hakee vuorojen kuljettajat, luojat ja autot, myös poistetut (K8, C5), ja muodostaa näkymät. */
export async function toShiftViews(
  repos: Repositories,
  shifts: readonly Shift[],
  currentUser: CurrentUser,
  now: Date,
): Promise<ShiftView[]> {
  const users = byId(
    await repos.users.listByIds(unique(shifts.flatMap((s) => [s.driverId, s.createdById]))),
  );
  const vehicles = byId(await repos.vehicles.listByIds(unique(shifts.map((s) => s.vehicleId))));
  const notes = await groupNoteViews(
    repos,
    await repos.notes.listForShifts(shifts.map((s) => s.id)),
    currentUser,
    (note) => note.shiftId,
  );
  const isSuperAdmin = currentUser.role === "SuperAdmin";

  return shifts.map((shift) => {
    const driver = users(shift.driverId);
    const vehicle = vehicles(shift.vehicleId);
    const phase = shift.phaseAt(now);
    const editable = isSuperAdmin && phase === "Upcoming";
    return {
      id: shift.id,
      driver: { id: driver.id, name: driver.name },
      vehicle: {
        id: vehicle.id,
        name: vehicle.name,
        taxiNumber: vehicle.taxiNumber,
        status: vehicle.status,
        isDeleted: vehicle.isDeleted,
      },
      startsAt: shift.range.startsAt,
      endsAt: shift.range.endsAt,
      info: shift.info,
      createdByName: users(shift.createdById).name,
      notes: notes.get(shift.id) ?? [],
      vehicleInService: phase === "Upcoming" && vehicle.status === "InService",
      canEdit: editable,
      canEditEndOnly: isSuperAdmin && phase === "Ongoing",
      canDelete: editable,
    };
  });
}

/** Yhden vuoron näkymä. */
export async function toShiftView(
  repos: Repositories,
  shift: Shift,
  currentUser: CurrentUser,
  now: Date,
): Promise<ShiftView> {
  const [view] = await toShiftViews(repos, [shift], currentUser, now);
  if (!view) throw new Error("Vuoron näkymä puuttuu");
  return view;
}

function unique(ids: string[]): string[] {
  return [...new Set(ids)];
}

/** Haku tunnisteella. Puuttuva rivi on rikki oleva viittaus, ei säännön hylkäys. */
function byId<T extends { id: string }>(rows: T[]): (id: string) => T {
  const map = new Map(rows.map((row) => [row.id, row]));
  return (id) => {
    const row = map.get(id);
    if (!row) throw new Error("Vuoro viittaa riviin, jota ei ole");
    return row;
  };
}
