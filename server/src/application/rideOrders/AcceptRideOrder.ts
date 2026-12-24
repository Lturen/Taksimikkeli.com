import type { Result } from "../../domain/shared/Result.js";
import {
  decideRideOrder,
  type DecidedRideOrder,
  type DecideRideOrderCommand,
  type DecideRideOrderDeps,
} from "./decideRideOrder.js";

/** Use case: SuperAdmin hyväksyy Uuden kyytitilauksen, ja tilaaja saa sähköpostin (R8, R11, R12, R15). */
export class AcceptRideOrder {
  constructor(private readonly deps: DecideRideOrderDeps) {}

  async execute(command: DecideRideOrderCommand): Promise<Result<DecidedRideOrder>> {
    return decideRideOrder(this.deps, command, "accept");
  }
}
