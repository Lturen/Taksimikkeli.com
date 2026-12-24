import { ok, type Result } from "../shared/Result.js";
import { requiredText } from "../shared/text.js";

/** Kirjoittajan syöttämät tiedot. Liitokset ovat valinnaisia ja toisistaan riippumattomia (M2). */
export interface NoteInput {
  content: string;
  vehicleId: string | null;
  shiftId: string | null;
  /** Kalenteripäivä `YYYY-MM-DD` Suomen aikaa (011 O5). */
  date: string | null;
}

/** Muistiinpanon kentät sellaisina kuin ne tallennetaan. */
export interface NoteProps extends NoteInput {
  id: string;
  authorId: string;
  createdAt: Date;
  editedAt: Date | null;
}

/** Tietojen rajat asetuksista (M1, kielto 7). */
export interface NoteLimits {
  contentMaxLength: number;
}

/** Entiteetti: henkilökunnan sisäinen muistiinpano pelkkänä tekstinä. */
export class Note {
  private constructor(private props: NoteProps) {}

  /** Luo muistiinpanon. Kirjoittaja ja luontiaika tulevat palvelimelta (M6). */
  static create(
    input: NoteInput & { id: string; authorId: string },
    limits: NoteLimits,
    now: Date,
  ): Result<Note> {
    const content = validateContent(input.content, limits);
    if (!content.ok) return content;
    const { id, authorId, vehicleId, shiftId, date } = input;
    return ok(
      new Note({
        id,
        authorId,
        content: content.value,
        vehicleId,
        shiftId,
        date,
        createdAt: now,
        editedAt: null,
      }),
    );
  }

  /** Palauttaa tallennetun muistiinpanon tarkistamatta sääntöjä uudelleen. */
  static restore(props: NoteProps): Note {
    return new Note({ ...props });
  }

  /** Tila tallennusta varten. */
  toProps(): NoteProps {
    return { ...this.props };
  }

  /** Muuttaa sisällön ja liitokset. Kirjoittaja ja luontiaika säilyvät (M6). */
  edit(input: NoteInput, limits: NoteLimits, now: Date): Result<void> {
    const content = validateContent(input.content, limits);
    if (!content.ok) return content;
    const { vehicleId, shiftId, date } = input;
    this.props = {
      ...this.props,
      content: content.value,
      vehicleId,
      shiftId,
      date,
      editedAt: now,
    };
    return ok(undefined);
  }

  /** Irrottaa poistetun vuoron. Muut liitokset säilyvät (M7). */
  detachShift(): void {
    this.props = { ...this.props, shiftId: null };
  }

  get id(): string {
    return this.props.id;
  }
  get authorId(): string {
    return this.props.authorId;
  }
  get content(): string {
    return this.props.content;
  }
  get vehicleId(): string | null {
    return this.props.vehicleId;
  }
  get shiftId(): string | null {
    return this.props.shiftId;
  }
  get date(): string | null {
    return this.props.date;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
  get editedAt(): Date | null {
    return this.props.editedAt;
  }
}

/** Rivinvaihdot säilyvät tekstin keskellä (M1, 011 O2). */
function validateContent(content: string, limits: NoteLimits): Result<string> {
  return requiredText("content", "Sisältö", content, limits.contentMaxLength);
}
