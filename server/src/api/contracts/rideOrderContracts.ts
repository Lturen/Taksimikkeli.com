import { z } from "zod";
import type { RideOrderView } from "../../application/rideOrders/RideOrderView.js";
import { formatDateTime, instantSchema } from "./dateTime.js";

const optionalString = z
  .string()
  .nullish()
  .transform((value) => value ?? null);

/** POST /api/ride-orders. IP-osoitetta, laitetta ja tilaa ei lueta pyynnöstä (R5, 009 H11). */
export const submitRideOrderSchema = z
  .object({
    name: z.string(),
    phone: z.string(),
    email: z.string(),
    pickupAddress: z.string(),
    destination: z.string(),
    pickupTime: instantSchema,
    passengers: z.number(),
    vehicleId: optionalString,
    details: optionalString,
    consent: z.boolean(),
    language: z.enum(["fi", "en"]),
  })
  .transform(({ vehicleId, ...fields }) => ({ ...fields, requestedVehicleId: vehicleId }));

/** POST /api/ride-orders/{id}/accept ja /reject. Runko voi puuttua kokonaan. */
export const decideRideOrderSchema = z
  .object({ message: optionalString })
  .optional()
  .transform((value) => ({ message: value?.message ?? null }));

/** RideOrder (rajapinta.md). */
export function toRideOrderResponse(order: RideOrderView, timeZone: string) {
  const optionalTime = (time: Date | null) => time && formatDateTime(time, timeZone);
  return {
    ...order,
    pickupTime: formatDateTime(order.pickupTime, timeZone),
    consentAt: formatDateTime(order.consentAt, timeZone),
    createdAt: formatDateTime(order.createdAt, timeZone),
    decidedAt: optionalTime(order.decidedAt),
    responseSentAt: optionalTime(order.responseSentAt),
  };
}
