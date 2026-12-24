import { LocalizedText, type LocalizedTextInput } from "../shared/LocalizedText.js";
import { fail, ok, type Result } from "../shared/Result.js";
import { ruleViolation } from "../shared/RuleViolation.js";
import { requireFullMinute } from "../shared/time.js";

/** SuperAdminin syöttämät tiedot. `visibleUntil: null` = näkyy, kunnes poistetaan. */
export interface AnnouncementInput {
  title: LocalizedTextInput;
  content: LocalizedTextInput;
  visibleFrom: Date;
  visibleUntil: Date | null;
}

interface AnnouncementContent {
  title: LocalizedText;
  content: LocalizedText;
  visibleFrom: Date;
  visibleUntil: Date | null;
}

/** Ilmoituksen kentät sellaisina kuin ne tallennetaan. */
export interface AnnouncementProps extends AnnouncementContent {
  id: string;
  authorId: string;
  createdAt: Date;
  editedAt: Date | null;
}

/** Tietojen rajat asetuksista (I1, kielto 7). */
export interface AnnouncementLimits {
  titleMaxLength: number;
  contentMaxLength: number;
}

/** Tila lasketaan aina hetkestä `now`, sitä ei tallenneta (I4). */
export type AnnouncementStatus = "Upcoming" | "Active" | "Expired";

/** Entiteetti: ajankohtainen ilmoitus etusivulla. */
export class Announcement {
  private constructor(private props: AnnouncementProps) {}

  /** Luo ilmoituksen. Kirjoittaja ja luontiaika tulevat palvelimelta (I5). */
  static create(
    input: AnnouncementInput & { id: string; authorId: string },
    limits: AnnouncementLimits,
    now: Date,
  ): Result<Announcement> {
    const content = validateContent(input, limits);
    if (!content.ok) return content;
    const { id, authorId } = input;
    return ok(new Announcement({ id, authorId, ...content.value, createdAt: now, editedAt: null }));
  }

  /** Palauttaa tallennetun ilmoituksen tarkistamatta sääntöjä uudelleen. */
  static restore(props: AnnouncementProps): Announcement {
    return new Announcement({ ...props });
  }

  /** Tila tallennusta varten. */
  toProps(): AnnouncementProps {
    return { ...this.props };
  }

  /** Muuttaa tekstit ja ajat. Kirjoittaja ja luontiaika säilyvät (I5). */
  update(input: AnnouncementInput, limits: AnnouncementLimits, now: Date): Result<void> {
    const content = validateContent(input, limits);
    if (!content.ok) return content;
    this.props = { ...this.props, ...content.value, editedAt: now };
    return ok(undefined);
  }

  /** Alkuhetki kuuluu voimassaoloon, päättymishetki ei (I4, 008 A2). */
  status(now: Date): AnnouncementStatus {
    if (now < this.visibleFrom) return "Upcoming";
    return this.visibleUntil === null || now < this.visibleUntil ? "Active" : "Expired";
  }

  /** Näkyykö ilmoitus kävijälle hetkellä `now` (I4). */
  isVisible(now: Date): boolean {
    return this.status(now) === "Active";
  }

  get id(): string {
    return this.props.id;
  }
  get authorId(): string {
    return this.props.authorId;
  }
  get title(): LocalizedText {
    return this.props.title;
  }
  get content(): LocalizedText {
    return this.props.content;
  }
  get visibleFrom(): Date {
    return this.props.visibleFrom;
  }
  get visibleUntil(): Date | null {
    return this.props.visibleUntil;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
  get editedAt(): Date | null {
    return this.props.editedAt;
  }
}

/** Tarkistaa tekstit (I1), minuutin tarkkuuden (008 O2) ja aikojen järjestyksen (I2). */
function validateContent(
  input: AnnouncementInput,
  limits: AnnouncementLimits,
): Result<AnnouncementContent> {
  const { visibleFrom, visibleUntil } = input;
  const title = LocalizedText.create(input.title, {
    field: "title",
    maxLength: limits.titleMaxLength,
  });
  if (!title.ok) return title;
  const content = LocalizedText.create(input.content, {
    field: "content",
    maxLength: limits.contentMaxLength,
  });
  if (!content.ok) return content;

  const from = requireFullMinute("visibleFrom", visibleFrom);
  if (!from.ok) return from;
  if (visibleUntil !== null) {
    const until = requireFullMinute("visibleUntil", visibleUntil);
    if (!until.ok) return until;
    if (visibleUntil <= visibleFrom) {
      return fail(
        ruleViolation("INVALID_TIME_RANGE", "Päättymisajan on oltava alkamisajan jälkeen."),
      );
    }
  }
  return ok({ title: title.value, content: content.value, visibleFrom, visibleUntil });
}
