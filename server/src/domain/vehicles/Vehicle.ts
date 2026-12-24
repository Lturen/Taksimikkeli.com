import { nextImageNumber, validateImageAlt, type StoredImage } from "../blog/Image.js";
import type { LocalizedText, LocalizedTextInput } from "../shared/LocalizedText.js";
import { fail, ok, type Result } from "../shared/Result.js";
import { ruleViolation } from "../shared/RuleViolation.js";
import { Slug } from "../shared/Slug.js";
import { requiredText } from "../shared/text.js";
import type { VehicleStatus } from "./VehicleStatus.js";

/** SuperAdminin syöttämät tiedot. */
export interface VehicleDetails {
  name: string;
  registrationNumber: string;
  taxiNumber: string;
  seats: number;
}

/** Auton kentät sellaisina kuin ne tallennetaan. */
export interface VehicleProps extends VehicleDetails {
  id: string;
  status: VehicleStatus;
  image: StoredImage | null;
  imageAlt: LocalizedText | null;
  /** Seuraavan kuvan numero. Ei pienene, vaikka kuva poistetaan (A112). */
  nextImageNumber: number;
  deletedAt: Date | null;
}

/** Tietojen rajat asetuksista (C2, B9, kielto 7). */
export interface VehicleLimits {
  nameMaxLength: number;
  registrationNumberMaxLength: number;
  taxiNumberMaxLength: number;
  maxSeats: number;
  imageAltMaxLength: number;
}

/** Entiteetti: yrityksen taksi. Poistettu auto säilyy rivinä vanhoja vuoroja varten (C5). */
export class Vehicle {
  private constructor(private props: VehicleProps) {}

  /** Luo uuden auton ilman kuvaa tilaan Käytössä (004 O2). Toteuttaa säännön C2. */
  static create(input: VehicleDetails & { id: string }, limits: VehicleLimits): Result<Vehicle> {
    const details = validateDetails(input, limits);
    if (!details.ok) return details;
    return ok(
      new Vehicle({
        id: input.id,
        ...details.value,
        status: "InUse",
        image: null,
        imageAlt: null,
        nextImageNumber: 1,
        deletedAt: null,
      }),
    );
  }

  /** Palauttaa tallennetun auton tarkistamatta sääntöjä uudelleen. */
  static restore(props: VehicleProps): Vehicle {
    return new Vehicle({ ...props });
  }

  /** Tila tallennusta varten. */
  toProps(): VehicleProps {
    return { ...this.props };
  }

  /** Muuttaa tiedot (C2). Jos jokin tieto on virheellinen, mikään ei muutu. */
  updateDetails(input: VehicleDetails, limits: VehicleLimits): Result<void> {
    const details = validateDetails(input, limits);
    if (!details.ok) return details;
    this.props = { ...this.props, ...details.value };
    return ok(undefined);
  }

  /** Asettaa tai poistaa kuvan ja sen kuvaustekstin (C8, B9). */
  changeImage(
    input: { image: StoredImage | null; imageAlt: LocalizedTextInput | null },
    limits: VehicleLimits,
  ): Result<void> {
    const { image } = input;
    const imageAlt = validateImageAlt(image, input.imageAlt, limits.imageAltMaxLength);
    if (!imageAlt.ok) return imageAlt;
    this.props = {
      ...this.props,
      image,
      imageAlt: imageAlt.value,
      nextImageNumber: nextImageNumber(this.nextImageNumber, this.image, image, this.imageSlug),
    };
    return ok(undefined);
  }

  /** Siirtää huoltoon tai takaisin käyttöön, myös kesken vuoron (C4, 004 O6). */
  changeStatus(status: VehicleStatus): void {
    this.props = { ...this.props, status };
  }

  /** Merkitsee poistetuksi ja irrottaa kuvan (C5, C8). Toistettu poisto säilyttää ensimmäisen hetken. */
  markDeleted(now: Date): void {
    if (this.isDeleted) return;
    this.props = { ...this.props, image: null, imageAlt: null, deletedAt: now };
  }

  get id(): string {
    return this.props.id;
  }
  get name(): string {
    return this.props.name;
  }
  get registrationNumber(): string {
    return this.props.registrationNumber;
  }
  get taxiNumber(): string {
    return this.props.taxiNumber;
  }
  get seats(): number {
    return this.props.seats;
  }
  get status(): VehicleStatus {
    return this.props.status;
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
  /** Uuden kuvan tiedostonimen pohja nykyisestä nimestä (B11). */
  get imageSlug(): string {
    return Slug.fromTitle(this.name).value;
  }
  get deletedAt(): Date | null {
    return this.props.deletedAt;
  }
  get isDeleted(): boolean {
    return this.props.deletedAt !== null;
  }
}

/** Tarkistaa ja siistii tiedot (C2, 004 O5). */
function validateDetails(input: VehicleDetails, limits: VehicleLimits): Result<VehicleDetails> {
  const name = requiredText("name", "Nimi", input.name, limits.nameMaxLength);
  if (!name.ok) return name;

  const registrationNumber = requiredText(
    "registrationNumber",
    "Rekisterinumero",
    input.registrationNumber.toUpperCase(),
    limits.registrationNumberMaxLength,
  );
  if (!registrationNumber.ok) return registrationNumber;

  const taxiNumber = requiredText(
    "taxiNumber",
    "Autonumero",
    input.taxiNumber,
    limits.taxiNumberMaxLength,
  );
  if (!taxiNumber.ok) return taxiNumber;
  if (!/^[0-9]+$/.test(taxiNumber.value)) {
    return fail(
      ruleViolation("FIELD_INVALID", "Autonumerossa saa olla vain numeroita.", {
        field: "taxiNumber",
        reason: "format",
      }),
    );
  }

  const { seats } = input;
  if (!Number.isInteger(seats) || seats < 1 || seats > limits.maxSeats) {
    return fail(
      ruleViolation("FIELD_INVALID", `Paikkamäärä on 1–${limits.maxSeats}.`, {
        field: "seats",
        reason: "range",
        min: 1,
        max: limits.maxSeats,
      }),
    );
  }

  return ok({
    name: name.value,
    registrationNumber: registrationNumber.value,
    taxiNumber: taxiNumber.value,
    seats,
  });
}
