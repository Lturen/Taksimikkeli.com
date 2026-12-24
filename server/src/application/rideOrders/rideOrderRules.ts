import type { EmailSender, OutgoingEmail } from "../../domain/ports/EmailSender.js";
import type { Logger } from "../../domain/ports/Logger.js";
import { fail, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import type { Vehicle } from "../../domain/vehicles/Vehicle.js";
import { byName } from "../shared/byName.js";

/** Lomakkeella valittavat autot: Käytössä olevat nimen mukaan (C6). */
export function availableVehicles(vehicles: readonly Vehicle[]): Vehicle[] {
  return vehicles.filter((v) => v.status === "InUse").sort(byName);
}

/** Suurin henkilömäärä, eli suurin paikkamäärä valittavissa autoissa (R3). */
export function maxPassengers(available: readonly Vehicle[]): number {
  return Math.max(0, ...available.map((v) => v.seats));
}

/** Hylkäys: tilausta ei ole tai se on jo poistettu (R10, 009 H17). */
export function rideOrderNotFound(): Result<never> {
  return fail(ruleViolation("RIDE_ORDER_NOT_FOUND", "Kyytitilausta ei löydy."));
}

/**
 * Lähettää sähköpostin. Epäonnistuminen ei peru tallennusta (R7, R12, kielto 11). Lokiin menee vain
 * virheen koodi, koska palvelimen virheviestissä voi olla vastaanottajan osoite (kielto 9).
 */
export async function trySend(
  deps: { emailSender: EmailSender; logger: Logger },
  email: OutgoingEmail,
  rideOrderId: string,
): Promise<boolean> {
  try {
    await deps.emailSender.send(email);
    return true;
  } catch (error) {
    const code = (error as { code?: unknown } | null)?.code;
    deps.logger.error("Sähköpostin lähetys epäonnistui", {
      kind: email.kind,
      rideOrderId,
      code: typeof code === "string" ? code : "UNKNOWN",
    });
    return false;
  }
}
