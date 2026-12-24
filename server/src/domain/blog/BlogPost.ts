import type { Language } from "../shared/Language.js";
import { fail, ok, type Result } from "../shared/Result.js";
import { ruleViolation } from "../shared/RuleViolation.js";
import { optionalText, requiredText } from "../shared/text.js";
import { numberAfter, type StoredImage } from "./Image.js";

/** Kirjoittajan syöttämät tiedot. */
export interface BlogPostContent {
  title: string;
  content: string;
  language: Language;
  showAuthorName: boolean;
  image: StoredImage | null;
  imageAlt: string | null;
}

/** Postauksen kentät sellaisina kuin ne tallennetaan. */
export interface BlogPostProps extends BlogPostContent {
  id: string;
  authorId: string;
  slug: string;
  /** Seuraavan kuvan numero. Ei pienene, vaikka kuva poistetaan (A112). */
  nextImageNumber: number;
  publishedAt: Date;
  editedAt: Date | null;
}

/** Tietojen rajat asetuksista (B1, B9, kielto 7). */
export interface BlogPostLimits {
  titleMaxLength: number;
  contentMaxLength: number;
  imageAltMaxLength: number;
}

/** Entiteetti: blogipostaus pelkkänä tekstinä ja enintään yhdellä kuvalla. */
export class BlogPost {
  private constructor(private props: BlogPostProps) {}

  /** Luo postauksen, joka on heti julkinen (B1, B5, 006 O1). */
  static publish(
    input: BlogPostContent & { id: string; authorId: string; slug: string },
    limits: BlogPostLimits,
    now: Date,
  ): Result<BlogPost> {
    const content = validateContent(input, limits);
    if (!content.ok) return content;
    const { id, authorId, slug } = input;
    return ok(
      new BlogPost({
        id,
        authorId,
        slug,
        ...content.value,
        nextImageNumber: input.image === null ? 1 : numberAfter(input.image.fileName, slug),
        publishedAt: now,
        editedAt: null,
      }),
    );
  }

  /** Palauttaa tallennetun postauksen tarkistamatta sääntöjä uudelleen. */
  static restore(props: BlogPostProps): BlogPost {
    return new BlogPost({ ...props });
  }

  /** Tila tallennusta varten. */
  toProps(): BlogPostProps {
    return { ...this.props };
  }

  /** Muuttaa sisällön. Osoite, kirjoittaja ja julkaisuaika eivät muutu (B5, B12). */
  edit(input: BlogPostContent, limits: BlogPostLimits, now: Date): Result<void> {
    const content = validateContent(input, limits);
    if (!content.ok) return content;
    const isNewImage = input.image !== null && input.image.fileName !== this.image?.fileName;
    this.props = {
      ...this.props,
      ...content.value,
      nextImageNumber:
        isNewImage && input.image !== null
          ? Math.max(this.nextImageNumber + 1, numberAfter(input.image.fileName, this.slug))
          : this.nextImageNumber,
      editedAt: now,
    };
    return ok(undefined);
  }

  /** Sivustolla näkyvä nimi: yritys, ellei kirjoittaja näytä omaansa (B10). */
  byline(authorName: string, companyName: string): string {
    return this.showAuthorName ? authorName : companyName;
  }

  get id(): string {
    return this.props.id;
  }
  get authorId(): string {
    return this.props.authorId;
  }
  get slug(): string {
    return this.props.slug;
  }
  get title(): string {
    return this.props.title;
  }
  get content(): string {
    return this.props.content;
  }
  get language(): Language {
    return this.props.language;
  }
  get showAuthorName(): boolean {
    return this.props.showAuthorName;
  }
  get image(): StoredImage | null {
    return this.props.image;
  }
  get imageAlt(): string | null {
    return this.props.imageAlt;
  }
  get nextImageNumber(): number {
    return this.props.nextImageNumber;
  }
  get publishedAt(): Date {
    return this.props.publishedAt;
  }
  get editedAt(): Date | null {
    return this.props.editedAt;
  }
}

/** Tarkistaa ja siistii tekstit (B1, 006 O3) ja kuvatekstin (B9). */
function validateContent(input: BlogPostContent, limits: BlogPostLimits): Result<BlogPostContent> {
  const title = requiredText("title", "Otsikko", input.title, limits.titleMaxLength);
  if (!title.ok) return title;
  const content = requiredText("content", "Sisältö", input.content, limits.contentMaxLength);
  if (!content.ok) return content;
  const imageAlt = optionalText(
    "imageAlt",
    "Kuvan kuvausteksti",
    input.imageAlt,
    limits.imageAltMaxLength,
  );
  if (!imageAlt.ok) return imageAlt;
  if (imageAlt.value !== null && input.image === null) {
    return fail(
      ruleViolation("FIELD_INVALID", "Kuvaustekstin voi antaa vain kuvalle.", {
        field: "imageAlt",
        reason: "format",
      }),
    );
  }
  const { language, showAuthorName, image } = input;
  return ok({
    title: title.value,
    content: content.value,
    language,
    showAuthorName,
    image,
    imageAlt: imageAlt.value,
  });
}
