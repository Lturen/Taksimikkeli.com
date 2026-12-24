import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { forbidden } from "../shared/requireSuperAdmin.js";
import { checkLinks, loadLinkTargets, noteNotFound, type NoteCommandInput } from "./noteRules.js";
import { canEditNote, toNoteView, type NoteView } from "./NoteView.js";

/** Muistiinpanon uudet tiedot. Puuttuva liitos poistuu. */
export interface UpdateNoteCommand extends NoteCommandInput {
  currentUser: CurrentUser;
  noteId: string;
}

/** Riippuvuudet konstruktorissa. */
export interface UpdateNoteDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
  settings: Settings;
}

/** Use case: kirjoittaja muokkaa omaa muistiinpanoaan (M5). */
export class UpdateNote {
  constructor(private readonly deps: UpdateNoteDeps) {}

  async execute(command: UpdateNoteCommand): Promise<Result<NoteView>> {
    const { unitOfWork, clock, settings } = this.deps;
    const { currentUser, content, vehicleId = null, shiftId = null, date = null } = command;
    const now = clock.now();

    return unitOfWork.run(async (repos) => {
      const targets = await loadLinkTargets(repos, command);
      const note = await repos.notes.findByIdForUpdate(command.noteId);
      if (note === null) return noteNotFound();
      if (!canEditNote(note, currentUser)) return fail(forbidden());
      const links = checkLinks(command, targets, note);
      if (!links.ok) return links;

      const edited = note.edit(
        { content, vehicleId, shiftId, date },
        { contentMaxLength: settings.noteMaxLength },
        now,
      );
      if (!edited.ok) return edited;
      const saved = await repos.notes.save(note);
      return saved.ok ? ok(await toNoteView(repos, note, currentUser)) : saved;
    });
  }
}
