import { Note } from "../../domain/notes/Note.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { checkLinks, loadLinkTargets, type NoteCommandInput } from "./noteRules.js";
import { toNoteView, type NoteView } from "./NoteView.js";

/** Uusi muistiinpano. Kirjoittaja on aina kutsuja (M6). */
export interface CreateNoteCommand extends NoteCommandInput {
  currentUser: CurrentUser;
}

/** Riippuvuudet konstruktorissa. */
export interface CreateNoteDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
  settings: Settings;
}

/** Use case: kuka tahansa kirjautunut kirjoittaa muistiinpanon (M1–M4, M6). */
export class CreateNote {
  constructor(private readonly deps: CreateNoteDeps) {}

  async execute(command: CreateNoteCommand): Promise<Result<NoteView>> {
    const { unitOfWork, clock, settings } = this.deps;
    const { currentUser, content, vehicleId = null, shiftId = null, date = null } = command;
    const now = clock.now();

    return unitOfWork.run(async (repos) => {
      const targets = await loadLinkTargets(repos, command);
      const links = checkLinks(command, targets, { vehicleId: null, shiftId: null });
      if (!links.ok) return links;
      const note = Note.create(
        { id: repos.notes.nextId(), authorId: currentUser.id, content, vehicleId, shiftId, date },
        { contentMaxLength: settings.noteMaxLength },
        now,
      );
      if (!note.ok) return note;
      const added = await repos.notes.add(note.value);
      return added.ok ? ok(await toNoteView(repos, note.value, currentUser)) : added;
    });
  }
}
