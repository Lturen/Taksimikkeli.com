import { nextImageNumber, type StoredImage } from "../blog/Image.js";
import { LocalizedText, type LocalizedTextInput } from "../shared/LocalizedText.js";
import { fail, ok, type Result } from "../shared/Result.js";
import { ruleViolation } from "../shared/RuleViolation.js";

/** SuperAdminin syöttämät tiedot. */
export interface ServiceOfferingInput {
  title: LocalizedTextInput;
  description: LocalizedTextInput;
  visible: boolean;
  image: StoredImage | null;
  imageAlt: LocalizedTextInput | null;
}

interface ServiceOfferingContent {
  title: LocalizedText;
  description: LocalizedText;
  visible: boolean;
  image: StoredImage | null;
  imageAlt: LocalizedText | null;
}

/** Palvelun kentät sellaisina kuin ne tallennetaan. */
export interface ServiceOfferingProps extends ServiceOfferingContent {
  id: string;
  slug: string;
  /** Paikka listalla, pienin ensin (P3). */
  position: number;
  /** Seuraavan kuvan numero. Ei pienene, vaikka kuva poistetaan (A112). */
  nextImageNumber: number;
  createdAt: Date;
  editedAt: Date | null;
}

/** Tietojen rajat asetuksista (P1, B9, kielto 7). */
export interface ServiceOfferingLimits {
  titleMaxLength: number;
  descriptionMaxLength: number;
  imageAltMaxLength: number;
}

/** Entiteetti: yrityksen palvelu, jolla on oma sivu (P1, P6). */
export class ServiceOffering {
  private constructor(private props: ServiceOfferingProps) {}

  /** Luo palvelun annettuun paikkaan. */
  static create(
    input: ServiceOfferingInput & { id: string; slug: string; position: number },
    limits: ServiceOfferingLimits,
    now: Date,
  ): Result<ServiceOffering> {
    const content = validateContent(input, limits);
    if (!content.ok) return content;
    const { id, slug, position } = input;
    return ok(
      new ServiceOffering({
        id,
        slug,
        position,
        ...content.value,
        nextImageNumber: nextImageNumber(1, null, input.image, slug),
        createdAt: now,
        editedAt: null,
      }),
    );
  }

  /** Palauttaa tallennetun palvelun tarkistamatta sääntöjä uudelleen. */
  static restore(props: ServiceOfferingProps): ServiceOffering {
    return new ServiceOffering({ ...props });
  }

  /** Tila tallennusta varten. */
  toProps(): ServiceOfferingProps {
    return { ...this.props };
  }

  /** Muuttaa tekstit, näkyvyyden ja kuvan. Osoite ja paikka eivät muutu (P7). */
  update(input: ServiceOfferingInput, limits: ServiceOfferingLimits, now: Date): Result<void> {
    const content = validateContent(input, limits);
    if (!content.ok) return content;
    this.props = {
      ...this.props,
      ...content.value,
      nextImageNumber: nextImageNumber(this.nextImageNumber, this.image, input.image, this.slug),
      editedAt: now,
    };
    return ok(undefined);
  }

  /** Vaihtaa paikan listalla (P3). Järjestys ei ole sisällön muokkaus, joten `editedAt` säilyy. */
  moveTo(position: number): void {
    this.props = { ...this.props, position };
  }

  get id(): string {
    return this.props.id;
  }
  get slug(): string {
    return this.props.slug;
  }
  get position(): number {
    return this.props.position;
  }
  get title(): LocalizedText {
    return this.props.title;
  }
  get description(): LocalizedText {
    return this.props.description;
  }
  get visible(): boolean {
    return this.props.visible;
  }
  get image(): StoredImage | null {
    return this.props.image;
  }
  get imageAlt(): LocalizedText | null {
    return this.props.imageAlt;
  }
  get nextImageNumber(): number {
    return this.props.nextImageNumber;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
  get editedAt(): Date | null {
    return this.props.editedAt;
  }
}

/** Tarkistaa tekstit (P1) ja kuvatekstin (B9, 007 O6). */
function validateContent(
  input: ServiceOfferingInput,
  limits: ServiceOfferingLimits,
): Result<ServiceOfferingContent> {
  const title = LocalizedText.create(input.title, {
    field: "title",
    maxLength: limits.titleMaxLength,
  });
  if (!title.ok) return title;
  const description = LocalizedText.create(input.description, {
    field: "description",
    maxLength: limits.descriptionMaxLength,
  });
  if (!description.ok) return description;
  const imageAlt = validateImageAlt(input, limits.imageAltMaxLength);
  if (!imageAlt.ok) return imageAlt;
  return ok({
    title: title.value,
    description: description.value,
    visible: input.visible,
    image: input.image,
    imageAlt: imageAlt.value,
  });
}

function validateImageAlt(
  { image, imageAlt }: ServiceOfferingInput,
  maxLength: number,
): Result<LocalizedText | null> {
  if (imageAlt === null || `${imageAlt.fi}${imageAlt.en ?? ""}`.trim() === "") return ok(null);
  if (image === null) {
    return fail(
      ruleViolation("FIELD_INVALID", "Kuvaustekstin voi antaa vain kuvalle.", {
        field: "imageAlt",
        reason: "format",
      }),
    );
  }
  return LocalizedText.create(imageAlt, { field: "imageAlt", maxLength });
}
