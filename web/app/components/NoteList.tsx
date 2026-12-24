import { useTranslation } from "react-i18next";
import type { Note } from "../api/types";
import { Paragraphs } from "./Text";
import { Time } from "./Time";

/** Kirjoittaja, luontiaika ja muokkausaika (011 O3). */
export function NoteInfo({ note }: { note: Note }) {
  const { t } = useTranslation();
  return (
    <p className="muted">
      {note.authorName} · <Time value={note.createdAt} />
      {note.editedAt && (
        <>
          {" "}
          · {t("blog.edited")} <Time value={note.editedAt} />
        </>
      )}
    </p>
  );
}

/** Autoon, vuoroon tai päivään liitetyt muistiinpanot luettavina (011 O4). */
export function NoteList({ notes, className }: { notes: Note[]; className?: string | undefined }) {
  if (notes.length === 0) return null;
  return (
    <ul className={className}>
      {notes.map((note) => (
        <li key={note.id}>
          <Paragraphs text={note.content} />
          <NoteInfo note={note} />
        </li>
      ))}
    </ul>
  );
}
