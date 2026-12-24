import type { EmailSender } from "../../domain/ports/EmailSender.js";
import type { Logger } from "../../domain/ports/Logger.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { rideOrderNotFound, trySend } from "./rideOrderRules.js";
import { toRideOrderView, type RideOrderView } from "./RideOrderView.js";

/** Päätös tilauksesta ja viesti tilaajalle (R14). */
export interface DecideRideOrderCommand {
  currentUser: CurrentUser;
  rideOrderId: string;
  message?: string | null;
}

/** Päätetty tilaus. `emailSent: false` = tilaajalle on soitettava (R12). */
export interface DecidedRideOrder {
  rideOrder: RideOrderView;
  emailSent: boolean;
}

/** Hyväksynnän ja hylkäyksen riippuvuudet. */
export interface DecideRideOrderDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
  settings: Settings;
  emailSender: EmailSender;
  logger: Logger;
}

/**
 * Hyväksynnän ja hylkäyksen yhteinen kulku: päätös tallennetaan ensin, sitten lähetetään viesti, ja
 * onnistuneen lähetyksen aika merkitään lopuksi (R11, R12).
 */
export async function decideRideOrder(
  deps: DecideRideOrderDeps,
  command: DecideRideOrderCommand,
  decision: "accept" | "reject",
): Promise<Result<DecidedRideOrder>> {
  const { unitOfWork, clock, settings } = deps;
  const { currentUser, rideOrderId, message = null } = command;
  const allowed = requireSuperAdmin(currentUser);
  if (!allowed.ok) return allowed;
  const now = clock.now();

  const decided = await unitOfWork.run(async (repos) => {
    const order = await repos.rideOrders.findByIdForUpdate(rideOrderId);
    if (order === null) return rideOrderNotFound();
    const result = order[decision](
      { decidedById: currentUser.id, message },
      { messageMaxLength: settings.rideOrderMessageMaxLength },
      now,
    );
    if (!result.ok) return result;
    const saved = await repos.rideOrders.save(order);
    if (!saved.ok) return saved;
    return ok({ order, view: await toRideOrderView(repos, order, now) });
  });
  if (!decided.ok) return decided;

  const { order, view } = decided.value;
  const emailSent = await trySend(
    deps,
    {
      kind: decision === "accept" ? "RideOrderAccepted" : "RideOrderRejected",
      to: order.email.value,
      language: order.language,
      pickupTime: order.pickupTime,
      pickupAddress: order.pickupAddress,
      destination: order.destination,
      message: order.message,
    },
    order.id,
  );
  if (!emailSent) return ok({ rideOrder: view, emailSent });

  const responseSentAt = clock.now();
  await unitOfWork.run(async ({ rideOrders }) => {
    const sent = await rideOrders.findByIdForUpdate(order.id);
    if (sent === null) return; // poistettu tällä välin (R10)
    sent.markResponseSent(responseSentAt);
    await rideOrders.save(sent);
  });
  return ok({ rideOrder: { ...view, responseSentAt }, emailSent });
}
