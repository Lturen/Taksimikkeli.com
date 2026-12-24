import type { EmailSender } from "../../domain/ports/EmailSender.js";
import type { LocalTime } from "../../domain/ports/LocalTime.js";
import type { Logger } from "../../domain/ports/Logger.js";
import type { RideOrderRepository } from "../../domain/ports/RideOrderRepository.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { RideOrder, type RideOrderLimits } from "../../domain/rideOrders/RideOrder.js";
import type { Clock } from "../../domain/shared/Clock.js";
import type { Language } from "../../domain/shared/Language.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import { startOfMinute } from "../../domain/shared/time.js";
import type { Vehicle } from "../../domain/vehicles/Vehicle.js";
import { availableVehicles, maxPassengers, trySend } from "./rideOrderRules.js";

const HOUR_MS = 60 * 60 * 1000;

/** Lomakkeen tiedot. IP-osoite ja laite tulevat palvelimelta (R5). */
export interface SubmitRideOrderCommand {
  name: string;
  phone: string;
  email: string;
  pickupAddress: string;
  destination: string;
  pickupTime: Date;
  passengers: number;
  requestedVehicleId?: string | null;
  details?: string | null;
  consent: boolean;
  language: Language;
  ipAddress: string;
  device: string;
}

/** Riippuvuudet konstruktorissa. */
export interface SubmitRideOrderDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
  settings: Settings;
  localTime: LocalTime;
  emailSender: EmailSender;
  logger: Logger;
}

/** Use case: kuka tahansa lähettää kyytitilauksen, ja SuperAdminit saavat siitä tiedon (R1–R7). */
export class SubmitRideOrder {
  constructor(private readonly deps: SubmitRideOrderDeps) {}

  async execute(command: SubmitRideOrderCommand): Promise<Result<void>> {
    const { unitOfWork, clock, settings } = this.deps;
    const { requestedVehicleId = null, details = null } = command;
    const now = clock.now();

    const saved = await unitOfWork.run(async ({ rideOrders, users, vehicles }) => {
      const allowed = await checkHourlyLimit(
        rideOrders,
        command.ipAddress,
        settings.rideOrdersPerIpPerHour,
        now,
      );
      if (!allowed.ok) return allowed;
      const fits = checkPassengers(
        availableVehicles(await vehicles.listActive()),
        command.passengers,
        requestedVehicleId,
      );
      if (!fits.ok) return fits;

      const order = RideOrder.create(
        { ...command, id: rideOrders.nextId(), requestedVehicleId, details },
        this.limits(now),
        now,
      );
      if (!order.ok) return order;
      const added = await rideOrders.add(order.value);
      if (!added.ok) return added;
      const superAdmins = (await users.listActive()).filter((u) => u.role === "SuperAdmin");
      return ok({ order: order.value, recipients: superAdmins.map((u) => u.email.value) });
    });
    if (!saved.ok) return saved;

    // Vasta tallennuksen jälkeen: hidas tai epäonnistunut lähetys ei vaikuta tilaukseen (R7).
    const { order, recipients } = saved.value;
    const { id: rideOrderId, pickupTime, passengers, device, ipAddress } = order;
    await Promise.all(
      recipients.map((to) =>
        trySend(
          this.deps,
          { kind: "NewRideOrder", to, rideOrderId, pickupTime, passengers, device, ipAddress },
          rideOrderId,
        ),
      ),
    );
    return ok(undefined);
  }

  /** Noutoaika lasketaan kuluvan minuutin alusta, koska lomakkeella ei voi antaa sekunteja (R2). */
  private limits(now: Date): RideOrderLimits {
    const { settings, localTime } = this.deps;
    const minute = startOfMinute(now);
    return {
      nameMaxLength: settings.rideOrderNameMaxLength,
      emailMaxLength: settings.emailMaxLength,
      phoneMinLength: settings.rideOrderPhoneMinLength,
      phoneMaxLength: settings.rideOrderPhoneMaxLength,
      addressMaxLength: settings.rideOrderAddressMaxLength,
      detailsMaxLength: settings.rideOrderDetailsMaxLength,
      earliestPickup: new Date(minute.getTime() + settings.pickupMinHoursAhead * HOUR_MS),
      latestPickup: localTime.addMonths(minute, settings.pickupMaxMonthsAhead),
    };
  }
}

/** Enintään `limit` tilausta liukuvassa tunnissa samasta osoitteesta (R6). */
async function checkHourlyLimit(
  rideOrders: RideOrderRepository,
  ipAddress: string,
  limit: number,
  now: Date,
): Promise<Result<void>> {
  const since = new Date(now.getTime() - HOUR_MS);
  const recent = await rideOrders.listCreatedAtByIpSince(ipAddress, since);
  const blocking = recent.at(-limit);
  if (recent.length < limit || blocking === undefined) return ok(undefined);
  return fail(
    ruleViolation("TOO_MANY_RIDE_ORDERS", "Liian monta tilausta. Yritä myöhemmin tai soita.", {
      retryAfterSeconds: Math.ceil((blocking.getTime() + HOUR_MS - now.getTime()) / 1000),
    }),
  );
}

/** Henkilömäärä mahtuu johonkin Käytössä olevaan autoon ja toivottuun autoon (R3, C6). */
function checkPassengers(
  available: readonly Vehicle[],
  passengers: number,
  requestedVehicleId: string | null,
): Result<void> {
  const max = maxPassengers(available);
  if (max === 0) {
    return fail(ruleViolation("NO_VEHICLES_AVAILABLE", "Kyytiä ei voi nyt tilata lomakkeella."));
  }
  if (!Number.isInteger(passengers) || passengers < 1 || passengers > max) {
    return fail(
      ruleViolation("PASSENGERS_OUT_OF_RANGE", `Henkilömäärä on 1–${max}.`, { min: 1, max }),
    );
  }
  if (requestedVehicleId === null) return ok(undefined);

  const vehicle = available.find((v) => v.id === requestedVehicleId);
  if (vehicle === undefined) {
    return fail(ruleViolation("VEHICLE_NOT_AVAILABLE", "Toivottu auto ei ole tarjolla."));
  }
  if (passengers > vehicle.seats) {
    return fail(
      ruleViolation(
        "PASSENGERS_EXCEED_VEHICLE",
        `Toivotussa autossa on ${vehicle.seats} paikkaa.`,
        { max: vehicle.seats },
      ),
    );
  }
  return ok(undefined);
}
