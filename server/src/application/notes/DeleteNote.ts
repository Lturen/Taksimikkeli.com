import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { forbidden } from "../shared/requireSuperAdmin.js";
import { noteNotFound } from "./noteRules.js";
import { canDeleteNote } from "./NoteView.js";

/** Riippuvuudet konstruktorissa. */
export interface DeleteNoteDeps {
  unitOfWork: UnitOfWork;
}

/** Use case: kirjoittaja tai SuperAdmin poistaa muistiinpanon lopullisesti (M5, 011 O7). */
export class DeleteNote {
  constructor(private readonly deps: DeleteNoteDeps) {}

  async execute(command: { currentUser: CurrentUser; noteId: string }): Promise<Result<void>> {
    return this.deps.unitOfWork.run(async ({ notes }) => {
      const note = await notes.findByIdForUpdate(command.noteId);
      if (note === null) return noteNotFound();
      if (!canDeleteNote(note, command.currentUser)) return fail(forbidden());
      await notes.delete(note.id);
      return ok(undefined);
    });
  }
}
