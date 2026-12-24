import type { Repositories } from "../../domain/ports/UnitOfWork.js";
import type { RideOrder } from "../../domain/rideOrders/RideOrder.js";
import type { RideOrderStatus } from "../../domain/rideOrders/RideOrderStatus.js";
import type { Language } from "../../domain/shared/Language.js";
import { loadUserNames } from "../shared/userNames.js";

/** Tilaus SuperAdminille kaikkine tietoineen (R8). */
export interface RideOrderView {
  id: string;
  status: RideOrderStatus;
  name: string;
  phone: string;
  email: string;
  pickupAddress: string;
  destination: string;
  pickupTime: Date;
  passengers: number;
  requestedVehicle: { id: string; name: string; taxiNumber: string; isDeleted: boolean } | null;
  details: string | null;
  language: Language;
  ipAddress: string;
  device: string;
  consentAt: Date;
  createdAt: Date;
  decidedByName: string | null;
  decidedAt: Date | null;
  message: string | null;
  responseSentAt: Date | null;
  pickupTimePassed: boolean;
  canAccept: boolean;
  canReject: boolean;
}

/** Näkymät tilauksista annetussa järjestyksessä. */
export async function toRideOrderViews(
  repos: Repositories,
  orders: readonly RideOrder[],
  now: Date,
): Promise<RideOrderView[]> {
  const nameOf = await loadUserNames(
    repos.users,
    orders.flatMap((o) => o.decidedById ?? []),
  );
  const vehicleIds = [...new Set(orders.flatMap((o) => o.requestedVehicleId ?? []))];
  const vehicles = new Map((await repos.vehicles.listByIds(vehicleIds)).map((v) => [v.id, v]));

  return orders.map((order) => {
    const { decidedById, requestedVehicleId, email, ...fields } = order.toProps();
    const vehicle = requestedVehicleId === null ? undefined : vehicles.get(requestedVehicleId);
    const isNew = order.status === "New";
    const pickupTimePassed = order.isPickupTimePassed(now);
    return {
      ...fields,
      email: email.value,
      requestedVehicle: vehicle
        ? {
            id: vehicle.id,
            name: vehicle.name,
            taxiNumber: vehicle.taxiNumber,
            isDeleted: vehicle.isDeleted,
          }
        : null,
      decidedByName: decidedById === null ? null : nameOf(decidedById),
      pickupTimePassed,
      canAccept: isNew && !pickupTimePassed,
      canReject: isNew,
    };
  });
}

/** Näkymä yhdestä tilauksesta. */
export async function toRideOrderView(
  repos: Repositories,
  order: RideOrder,
  now: Date,
): Promise<RideOrderView> {
  const [view] = await toRideOrderViews(repos, [order], now);
  return view as RideOrderView;
}
