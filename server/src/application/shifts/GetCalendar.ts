import type { LocalTime } from "../../domain/ports/LocalTime.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import { TimeRange } from "../../domain/shared/TimeRange.js";
import { groupNoteViews, type NoteView } from "../notes/NoteView.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { toShiftViews, type ShiftView } from "./ShiftView.js";

/** Haettavat päivät muodossa `YYYY-MM-DD`, molemmat mukaan lukien. */
export interface GetCalendarCommand {
  currentUser: CurrentUser;
  from: string;
  to: string;
}

/** Riippuvuudet konstruktorissa. */
export interface GetCalendarDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
  settings: Settings;
  localTime: LocalTime;
}

/** Vuorot alkamisajan mukaan sekä päiviin liitetyt muistiinpanot päivän mukaan (011 O4). */
export interface CalendarView {
  from: string;
  to: string;
  shifts: ShiftView[];
  dayNotes: { date: string; notes: NoteView[] }[];
}

/** Use case: kaikki kirjautuneet näkevät kaikkien vuorot (V6). Päivät ovat Suomen ajassa (005 O1). */
export class GetCalendar {
  constructor(private readonly deps: GetCalendarDeps) {}

  async execute(command: GetCalendarCommand): Promise<Result<CalendarView>> {
    const { unitOfWork, clock, settings, localTime } = this.deps;
    const { currentUser, from, to } = command;
    const now = clock.now();

    const range = TimeRange.create({
      startsAt: localTime.startOfDay(from),
      endsAt: localTime.startOfDay(localTime.addDays(to, 1)),
    });
    if (!range.ok) return range;
    // Päivät lasketaan kalenterista, koska kesäajan vaihtuessa vuorokausi ei ole 24 h (V7).
    const max = settings.calendarMaxRangeDays;
    if (to >= localTime.addDays(from, max)) {
      return fail(
        ruleViolation("CALENDAR_RANGE_TOO_LONG", `Aikaväli on enintään ${max} päivää.`, { max }),
      );
    }

    return unitOfWork.run(async (repos) => {
      const shifts = await repos.shifts.listOverlapping(range.value);
      const notes = await groupNoteViews(
        repos,
        await repos.notes.listForDates(from, to),
        currentUser,
        (note) => note.date,
      );
      return ok({
        from,
        to,
        shifts: await toShiftViews(repos, shifts, currentUser, now),
        dayNotes: [...notes.keys()].sort().map((date) => ({ date, notes: notes.get(date) ?? [] })),
      });
    });
  }
}
