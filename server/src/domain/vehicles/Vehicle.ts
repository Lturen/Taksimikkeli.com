import { fail, ok, type Result } from "../shared/Result.js";
import { ruleViolation } from "../shared/RuleViolation.js";
import type { VehicleStatus } from "./VehicleStatus.js";

/** SuperAdminin syöttämät tiedot. */
export interface VehicleDetails {
  name: string;
  registrationNumber: string;
  taxiNumber: string;
  seats: number;
}

/** Auton kentät sellaisina kuin ne tallennetaan. */
export interface VehicleProps extends VehicleDetails {
  id: string;
  status: VehicleStatus;
  deletedAt: Date | null;
}

/** Tietojen rajat asetuksista (C2, kielto 7). */
export interface VehicleLimits {
  nameMaxLength: number;
  registrationNumberMaxLength: number;
  taxiNumberMaxLength: number;
  maxSeats: number;
}

/** Entiteetti: yrityksen taksi. Poistettu auto säilyy rivinä vanhoja vuoroja varten (C5). */
export class Vehicle {
  private constructor(private props: VehicleProps) {}

  /** Luo uuden auton tilaan Käytössä (004 O2). Toteuttaa säännön C2. */
  static create(input: VehicleDetails & { id: string }, limits: VehicleLimits): Result<Vehicle> {
    const details = validateDetails(input, limits);
    if (!details.ok) return details;
    return ok(new Vehicle({ id: input.id, ...details.value, status: "InUse", deletedAt: null }));
  }

  /** Palauttaa tallennetun auton tarkistamatta sääntöjä uudelleen. */
  static restore(props: VehicleProps): Vehicle {
    return new Vehicle({ ...props });
  }

  /** Tila tallennusta varten. */
  toProps(): VehicleProps {
    return { ...this.props };
  }

  /** Muuttaa tiedot (C2). Jos jokin tieto on virheellinen, mikään ei muutu. */
  updateDetails(input: VehicleDetails, limits: VehicleLimits): Result<void> {
    const details = validateDetails(input, limits);
    if (!details.ok) return details;
    this.props = { ...this.props, ...details.value };
    return ok(undefined);
  }

  /** Siirtää huoltoon tai takaisin käyttöön, myös kesken vuoron (C4, 004 O6). */
  changeStatus(status: VehicleStatus): void {
    this.props = { ...this.props, status };
  }

  /** Merkitsee poistetuksi (C5). Toistettu poisto säilyttää ensimmäisen hetken. */
  markDeleted(now: Date): void {
    if (this.isDeleted) return;
    this.props = { ...this.props, deletedAt: now };
  }

  get id(): string {
    return this.props.id;
  }
  get name(): string {
    return this.props.name;
  }
  get registrationNumber(): string {
    return this.props.registrationNumber;
  }
  get taxiNumber(): string {
    return this.props.taxiNumber;
  }
  get seats(): number {
    return this.props.seats;
  }
  get status(): VehicleStatus {
    return this.props.status;
  }
  get deletedAt(): Date | null {
    return this.props.deletedAt;
  }
  get isDeleted(): boolean {
    return this.props.deletedAt !== null;
  }
}

/** Tarkistaa ja siistii tiedot (C2, 004 O5). */
function validateDetails(input: VehicleDetails, limits: VehicleLimits): Result<VehicleDetails> {
  const name = requiredText("name", "Nimi", input.name, limits.nameMaxLength);
  if (!name.ok) return name;

  const registrationNumber = requiredText(
    "registrationNumber",
    "Rekisterinumero",
    input.registrationNumber.toUpperCase(),
    limits.registrationNumberMaxLength,
  );
  if (!registrationNumber.ok) return registrationNumber;

  const taxiNumber = requiredText(
    "taxiNumber",
    "Autonumero",
    input.taxiNumber,
    limits.taxiNumberMaxLength,
  );
  if (!taxiNumber.ok) return taxiNumber;
  if (!/^[0-9]+$/.test(taxiNumber.value)) {
    return fail(
      ruleViolation("FIELD_INVALID", "Autonumerossa saa olla vain numeroita.", {
        field: "taxiNumber",
        reason: "format",
      }),
    );
  }

  const { seats } = input;
  if (!Number.isInteger(seats) || seats < 1 || seats > limits.maxSeats) {
    return fail(
      ruleViolation("FIELD_INVALID", `Paikkamäärä on 1–${limits.maxSeats}.`, {
        field: "seats",
        reason: "range",
        min: 1,
        max: limits.maxSeats,
      }),
    );
  }

  return ok({
    name: name.value,
    registrationNumber: registrationNumber.value,
    taxiNumber: taxiNumber.value,
    seats,
  });
}

/** Pakollinen teksti, enintään `max` merkkiä välilyöntien poiston jälkeen. */
function requiredText(field: string, label: string, raw: string, max: number): Result<string> {
  const value = raw.trim();
  if (value === "") {
    return fail(
      ruleViolation("FIELD_INVALID", `${label} on pakollinen.`, { field, reason: "required" }),
    );
  }
  if ([...value].length > max) {
    return fail(
      ruleViolation("FIELD_INVALID", `${label} on liian pitkä (enintään ${max} merkkiä).`, {
        field,
        reason: "tooLong",
        max,
      }),
    );
  }
  return ok(value);
}
