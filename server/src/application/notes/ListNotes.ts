import type { LocalTime } from "../../domain/ports/LocalTime.js";
import type { NoteFilter } from "../../domain/ports/NoteRepository.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import type { Page } from "../shared/Page.js";
import { toNoteViews, type NoteView } from "./NoteView.js";

/** Haettava sivu ja rajaus. Aikaväli rajaa vain, kun molemmat päivät on annettu. */
export interface ListNotesCommand {
  currentUser: CurrentUser;
  page: number;
  vehicleId?: string | undefined;
  from?: string | undefined;
  to?: string | undefined;
}

/** Riippuvuudet konstruktorissa. */
export interface ListNotesDeps {
  unitOfWork: UnitOfWork;
  settings: Settings;
  localTime: LocalTime;
}

/** Use case: muistiinpanot kaikille kirjautuneille, uusin ensin (M4, 011 O9). */
export class ListNotes {
  constructor(private readonly deps: ListNotesDeps) {}

  async execute(command: ListNotesCommand): Promise<Result<Page<NoteView>>> {
    const { unitOfWork, settings } = this.deps;
    const page = { page: command.page, pageSize: settings.notesPageSize };
    return unitOfWork.run(async (repos) => {
      const { items, total } = await repos.notes.listPage(this.filter(command), page);
      return ok({ items: await toNoteViews(repos, items, command.currentUser), ...page, total });
    });
  }

  private filter({ vehicleId, from, to }: ListNotesCommand): NoteFilter {
    const { localTime } = this.deps;
    return {
      ...(vehicleId === undefined ? {} : { vehicleId }),
      ...(from === undefined || to === undefined
        ? {}
        : {
            period: {
              createdFrom: localTime.startOfDay(from),
              createdBefore: localTime.startOfDay(localTime.addDays(to, 1)),
              from,
              to,
            },
          }),
    };
  }
}
