import type { Repositories } from "../../domain/ports/UnitOfWork.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";

/** Muistiinpanon syötetyt tiedot kirjoitettaessa ja muokattaessa. */
export interface NoteCommandInput {
  content: string;
  vehicleId?: string | null;
  shiftId?: string | null;
  date?: string | null;
}

/** Liitettävät kohteet varattuina transaktion loppuun asti. */
export interface LinkTargets {
  vehicleExists: boolean;
  shiftExists: boolean;
}

/**
 * Hakee liitettävän auton ja vuoron. Kutsutaan ennen muistiinpanon varaamista, jotta lukitukset
 * tulevat samassa järjestyksessä kuin vuoron poistossa (auto, vuoro, muistiinpano).
 */
export async function loadLinkTargets(
  { vehicles, shifts }: Repositories,
  { vehicleId, shiftId }: NoteCommandInput,
): Promise<LinkTargets> {
  const vehicle = vehicleId ? await vehicles.findByIdForUpdate(vehicleId) : null;
  const shift = shiftId ? await shifts.findByIdForUpdate(shiftId) : null;
  return { vehicleExists: vehicle !== null && !vehicle.isDeleted, shiftExists: shift !== null };
}

/**
 * Uusi liitos vaatii olemassa olevan auton ja vuoron (M3). Ennallaan oleva liitos säilyy, vaikka
 * auto on poistettu (M7, A115).
 */
export function checkLinks(
  input: NoteCommandInput,
  targets: LinkTargets,
  current: { vehicleId: string | null; shiftId: string | null },
): Result<void> {
  const { vehicleId = null, shiftId = null } = input;
  if (vehicleId !== null && vehicleId !== current.vehicleId && !targets.vehicleExists) {
    return referenceNotFound("vehicleId", "Autoa ei löydy.");
  }
  if (shiftId !== null && shiftId !== current.shiftId && !targets.shiftExists) {
    return referenceNotFound("shiftId", "Vuoroa ei löydy.");
  }
  return ok(undefined);
}

/** Hylkäys: muistiinpanoa ei ole (011 H8). */
export function noteNotFound(): Result<never> {
  return fail(ruleViolation("NOTE_NOT_FOUND", "Muistiinpanoa ei löydy."));
}

function referenceNotFound(field: string, message: string): Result<never> {
  return fail(ruleViolation("REFERENCE_NOT_FOUND", message, { field }));
}
