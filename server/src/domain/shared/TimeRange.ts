import { fail, ok, type Result } from "./Result.js";
import { ruleViolation } from "./RuleViolation.js";

const HOUR_MS = 60 * 60 * 1000;

/** Arvo: aikaväli, jonka alku kuuluu väliin ja loppu ei (V1, V8). */
export class TimeRange {
  private constructor(
    readonly startsAt: Date,
    readonly endsAt: Date,
  ) {}

  /** Alku on ennen loppua (V1). `maxHours` rajaa keston todellisina tunteina (005 O1). */
  static create(
    input: { startsAt: Date; endsAt: Date },
    limits: { maxHours?: number } = {},
  ): Result<TimeRange> {
    const { startsAt, endsAt } = input;
    if (startsAt >= endsAt) {
      return fail(ruleViolation("INVALID_TIME_RANGE", "Alun on oltava ennen loppua."));
    }
    const { maxHours } = limits;
    if (maxHours !== undefined && endsAt.getTime() - startsAt.getTime() > maxHours * HOUR_MS) {
      return fail(
        ruleViolation("SHIFT_TOO_LONG", `Vuoro on enintään ${maxHours} tuntia.`, { max: maxHours }),
      );
    }
    return ok(new TimeRange(startsAt, endsAt));
  }

  /** Palauttaa tallennetun aikavälin tarkistamatta sääntöjä uudelleen. */
  static restore(input: { startsAt: Date; endsAt: Date }): TimeRange {
    return new TimeRange(input.startsAt, input.endsAt);
  }

  /** Leikkaavatko välit. Toisen lopusta alkava väli ei ole päällekkäinen (V8). */
  overlaps(other: TimeRange): boolean {
    return this.startsAt < other.endsAt && other.startsAt < this.endsAt;
  }
}
