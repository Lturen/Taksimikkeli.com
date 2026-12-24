import { ruleViolation, type RuleViolation } from "../shared/RuleViolation.js";

/** Hylkäys: autolla on jo päällekkäinen vuoro (V2). */
export function vehicleOnShift(): RuleViolation {
  return ruleViolation("VEHICLE_ON_SHIFT", "Auto on jo vuorossa samaan aikaan.");
}

/** Hylkäys: kuljettajalla on jo päällekkäinen vuoro (V3). */
export function driverOnShift(): RuleViolation {
  return ruleViolation("DRIVER_ON_SHIFT", "Kuljettaja on jo vuorossa samaan aikaan.");
}
