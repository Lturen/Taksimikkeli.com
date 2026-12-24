import { Router } from "express";
import type { GetCurrentUser } from "../../application/auth/GetCurrentUser.js";
import type { CreateNote } from "../../application/notes/CreateNote.js";
import type { DeleteNote } from "../../application/notes/DeleteNote.js";
import type { ListNotes } from "../../application/notes/ListNotes.js";
import type { UpdateNote } from "../../application/notes/UpdateNote.js";
import { toPageResponse } from "../contracts/blogContracts.js";
import { noteRequestSchema, notesQuerySchema, toNoteResponse } from "../contracts/noteContracts.js";
import { sendViolation } from "../errors/sendViolation.js";
import { authenticate, currentUserOf } from "../middleware/authenticate.js";
import { sendInvalidRequest } from "../middleware/errorHandler.js";

/** Muistiinpanot /api/notes (speksi 011). Vain kirjautuneille (M4). */
export function noteRoutes(deps: {
  getCurrentUser: GetCurrentUser;
  listNotes: ListNotes;
  createNote: CreateNote;
  updateNote: UpdateNote;
  deleteNote: DeleteNote;
  timeZone: string;
}): Router {
  const router = Router();
  router.use(authenticate(deps.getCurrentUser));

  router.get("/", async (req, res) => {
    const parsed = notesQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.listNotes.execute({
      currentUser: currentUserOf(res),
      ...parsed.data,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res
      .status(200)
      .json(toPageResponse(result.value, (note) => toNoteResponse(note, deps.timeZone)));
  });

  router.post("/", async (req, res) => {
    const parsed = noteRequestSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.createNote.execute({
      currentUser: currentUserOf(res),
      ...parsed.data,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(201).json(toNoteResponse(result.value, deps.timeZone));
  });

  router.put("/:id", async (req, res) => {
    const parsed = noteRequestSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.updateNote.execute({
      currentUser: currentUserOf(res),
      noteId: req.params.id,
      ...parsed.data,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(toNoteResponse(result.value, deps.timeZone));
  });

  router.delete("/:id", async (req, res) => {
    const result = await deps.deleteNote.execute({
      currentUser: currentUserOf(res),
      noteId: req.params.id,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(204).end();
  });

  return router;
}
