import { fail, ok, type Result } from "../shared/Result.js";
import { ruleViolation } from "../shared/RuleViolation.js";
import type { TimeRange } from "../shared/TimeRange.js";

const MINUTE_MS = 60 * 1000;

/** SuperAdminin syöttämät tiedot. */
export interface ShiftDetails {
  driverId: string;
  vehicleId: string;
  range: TimeRange;
  info: string | null;
}

/** Vuoron kentät sellaisina kuin ne tallennetaan. */
export interface ShiftProps extends ShiftDetails {
  id: string;
  createdById: string;
}

/** Tietojen rajat asetuksista (V10, kielto 7). */
export interface ShiftLimits {
  infoMaxLength: number;
}

/** Vuoron vaihe: tuleva, kesken tai päättynyt (005, Tavoite). Lasketaan aina hetkestä `now`. */
export type ShiftPhase = "Upcoming" | "Ongoing" | "Ended";

/** Entiteetti: kuljettajan vuoro autolla. */
export class Shift {
  private constructor(private props: ShiftProps) {}

  /** Luo vuoron, joka alkaa aikaisintaan kuluvalla minuutilla (V9, 005 O2). */
  static create(input: ShiftProps, limits: ShiftLimits, now: Date): Result<Shift> {
    const details = validateDetails(input, limits);
    if (!details.ok) return details;
    if (input.range.startsAt < startOfMinute(now)) return startInPast();
    return ok(new Shift({ id: input.id, createdById: input.createdById, ...details.value }));
  }

  /** Palauttaa tallennetun vuoron tarkistamatta sääntöjä uudelleen. */
  static restore(props: ShiftProps): Shift {
    return new Shift({ ...props });
  }

  /** Tila tallennusta varten. */
  toProps(): ShiftProps {
    return { ...this.props };
  }

  /**
   * Muuttaa vuoron (V9): tulevasta kaikki tiedot, kesken olevasta vain päättymisajan.
   * Jos muutos hylätään, mikään ei muutu.
   */
  update(input: ShiftDetails, limits: ShiftLimits, now: Date): Result<void> {
    const phase = this.phaseAt(now);
    if (phase === "Ended") return ended();

    const details = validateDetails(input, limits);
    if (!details.ok) return details;

    if (phase === "Ongoing") {
      if (!this.differsOnlyByEnd(details.value)) {
        return fail(
          ruleViolation(
            "SHIFT_ONLY_END_EDITABLE",
            "Kesken olevasta vuorosta voi muuttaa vain päättymisaikaa.",
          ),
        );
      }
      if (input.range.endsAt < startOfMinute(now)) {
        return fail(
          ruleViolation("SHIFT_END_IN_PAST", "Päättymisaika ei voi olla menneisyydessä."),
        );
      }
    } else if (input.range.startsAt < startOfMinute(now)) {
      return startInPast();
    }

    this.props = { ...this.props, ...details.value };
    return ok(undefined);
  }

  /** Vain tulevan vuoron voi poistaa (V9). */
  ensureDeletable(now: Date): Result<void> {
    switch (this.phaseAt(now)) {
      case "Upcoming":
        return ok(undefined);
      case "Ongoing":
        return fail(ruleViolation("SHIFT_ALREADY_STARTED", "Alkanutta vuoroa ei voi poistaa."));
      case "Ended":
        return ended();
    }
  }

  /** Vuoro on kesken alkuhetkestä, ja päättynyt päättymishetkestä alkaen. */
  phaseAt(now: Date): ShiftPhase {
    if (now < this.range.startsAt) return "Upcoming";
    return now < this.range.endsAt ? "Ongoing" : "Ended";
  }

  private differsOnlyByEnd(input: ShiftDetails): boolean {
    return (
      input.range.startsAt.getTime() === this.range.startsAt.getTime() &&
      input.driverId === this.driverId &&
      input.vehicleId === this.vehicleId &&
      input.info === this.info
    );
  }

  get id(): string {
    return this.props.id;
  }
  get driverId(): string {
    return this.props.driverId;
  }
  get vehicleId(): string {
    return this.props.vehicleId;
  }
  get range(): TimeRange {
    return this.props.range;
  }
  get info(): string | null {
    return this.props.info;
  }
  get createdById(): string {
    return this.props.createdById;
  }
}

/** Tarkistaa minuutin tarkkuuden (V9) ja siistii lisätiedon (V10). Tyhjä lisätieto on `null`. */
function validateDetails(input: ShiftDetails, limits: ShiftLimits): Result<ShiftDetails> {
  for (const field of ["startsAt", "endsAt"] as const) {
    if (input.range[field].getTime() % MINUTE_MS !== 0) {
      return fail(
        ruleViolation("FIELD_INVALID", "Ajat annetaan minuutin tarkkuudella.", {
          field,
          reason: "format",
        }),
      );
    }
  }

  const info = input.info?.trim() ?? "";
  if ([...info].length > limits.infoMaxLength) {
    return fail(
      ruleViolation(
        "FIELD_INVALID",
        `Lisätieto on liian pitkä (enintään ${limits.infoMaxLength} merkkiä).`,
        { field: "info", reason: "tooLong", max: limits.infoMaxLength },
      ),
    );
  }
  const { driverId, vehicleId, range } = input;
  return ok({ driverId, vehicleId, range, info: info === "" ? null : info });
}

function startOfMinute(instant: Date): Date {
  return new Date(Math.floor(instant.getTime() / MINUTE_MS) * MINUTE_MS);
}

function startInPast(): Result<never> {
  return fail(ruleViolation("SHIFT_START_IN_PAST", "Vuoro ei voi alkaa menneisyydessä."));
}

function ended(): Result<never> {
  return fail(ruleViolation("SHIFT_ENDED", "Päättynyttä vuoroa ei voi muuttaa."));
}
