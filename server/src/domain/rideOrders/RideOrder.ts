import { Email } from "../shared/Email.js";
import type { Language } from "../shared/Language.js";
import { fail, ok, type Result } from "../shared/Result.js";
import { ruleViolation } from "../shared/RuleViolation.js";
import { optionalText, requiredText } from "../shared/text.js";
import { requireFullMinute } from "../shared/time.js";
import type { RideOrderStatus } from "./RideOrderStatus.js";

/** Tilaajan lomake sekä palvelimen asettamat IP-osoite ja laite (R1, R5). */
export interface RideOrderInput {
  id: string;
  name: string;
  phone: string;
  email: string;
  pickupAddress: string;
  destination: string;
  pickupTime: Date;
  /** Tarkistetaan use casessa, koska raja riippuu autoista (R3). */
  passengers: number;
  requestedVehicleId: string | null;
  details: string | null;
  consent: boolean;
  language: Language;
  ipAddress: string;
  device: string;
}

/** Tilauksen kentät sellaisina kuin ne tallennetaan. */
export interface RideOrderProps {
  id: string;
  status: RideOrderStatus;
  name: string;
  phone: string;
  email: Email;
  pickupAddress: string;
  destination: string;
  pickupTime: Date;
  passengers: number;
  requestedVehicleId: string | null;
  details: string | null;
  language: Language;
  ipAddress: string;
  device: string;
  consentAt: Date;
  createdAt: Date;
  decidedById: string | null;
  decidedAt: Date | null;
  message: string | null;
  responseSentAt: Date | null;
}

/** Lomakkeen rajat asetuksista (009 O1) ja noutoajan rajat, jotka use case laskee (R2, A110). */
export interface RideOrderLimits {
  nameMaxLength: number;
  emailMaxLength: number;
  phoneMinLength: number;
  phoneMaxLength: number;
  addressMaxLength: number;
  detailsMaxLength: number;
  earliestPickup: Date;
  latestPickup: Date;
}

/** SuperAdminin päätös ja vapaaehtoinen viesti tilaajalle (R14). */
export interface RideOrderDecision {
  decidedById: string;
  message: string | null;
}

/** Entiteetti: kävijän toive kyydistä. */
export class RideOrder {
  private constructor(private props: RideOrderProps) {}

  /** Luo Uuden tilauksen. Suostumuksen aika ja luontiaika ovat palvelimen kellosta (R4, R5, R9). */
  static create(input: RideOrderInput, limits: RideOrderLimits, now: Date): Result<RideOrder> {
    const name = requiredText("name", "Nimi", input.name, limits.nameMaxLength);
    if (!name.ok) return name;
    const phone = validatePhone(input.phone, limits);
    if (!phone.ok) return phone;
    const email = Email.create(input.email, { maxLength: limits.emailMaxLength });
    if (!email.ok) return email;
    const { addressMaxLength } = limits;
    const pickupAddress = requiredText(
      "pickupAddress",
      "Nouto-osoite",
      input.pickupAddress,
      addressMaxLength,
    );
    if (!pickupAddress.ok) return pickupAddress;
    const destination = requiredText(
      "destination",
      "Määränpää",
      input.destination,
      addressMaxLength,
    );
    if (!destination.ok) return destination;
    const details = optionalText("details", "Lisätiedot", input.details, limits.detailsMaxLength);
    if (!details.ok) return details;

    const { pickupTime } = input;
    const fullMinute = requireFullMinute("pickupTime", pickupTime);
    if (!fullMinute.ok) return fullMinute;
    if (pickupTime < limits.earliestPickup || pickupTime > limits.latestPickup) {
      return fail(
        ruleViolation("PICKUP_TIME_OUT_OF_RANGE", "Noutoaika on liian pian tai liian kaukana."),
      );
    }
    if (!input.consent) {
      return fail(ruleViolation("CONSENT_REQUIRED", "Henkilötietojen käsittely on hyväksyttävä."));
    }

    const { id, passengers, requestedVehicleId, language, ipAddress, device } = input;
    return ok(
      new RideOrder({
        id,
        status: "New",
        name: name.value,
        phone: phone.value,
        email: email.value,
        pickupAddress: pickupAddress.value,
        destination: destination.value,
        pickupTime,
        passengers,
        requestedVehicleId,
        details: details.value,
        language,
        ipAddress,
        device,
        consentAt: now,
        createdAt: now,
        decidedById: null,
        decidedAt: null,
        message: null,
        responseSentAt: null,
      }),
    );
  }

  /** Palauttaa tallennetun tilauksen tarkistamatta sääntöjä uudelleen. */
  static restore(props: RideOrderProps): RideOrder {
    return new RideOrder({ ...props });
  }

  /** Tila tallennusta varten. */
  toProps(): RideOrderProps {
    return { ...this.props };
  }

  /** Hyväksyy Uuden tilauksen, jonka noutoaika ei ole mennyt (R11, R15). */
  accept(
    decision: RideOrderDecision,
    limits: { messageMaxLength: number },
    now: Date,
  ): Result<void> {
    if (this.status === "New" && this.isPickupTimePassed(now)) {
      return fail(
        ruleViolation("PICKUP_TIME_PASSED", "Noutoaika on mennyt. Tilauksen voi vain hylätä."),
      );
    }
    return this.decide("Accepted", decision, limits, now);
  }

  /** Hylkää Uuden tilauksen, myös menneellä noutoajalla (R11, R15). */
  reject(
    decision: RideOrderDecision,
    limits: { messageMaxLength: number },
    now: Date,
  ): Result<void> {
    return this.decide("Rejected", decision, limits, now);
  }

  /** Tallentaa ajan, jolloin päätös lähti tilaajalle (R12). */
  markResponseSent(now: Date): void {
    this.props = { ...this.props, responseSentAt: now };
  }

  /** Onko noutoaika mennyt (R15). */
  isPickupTimePassed(now: Date): boolean {
    return now > this.pickupTime;
  }

  private decide(
    status: RideOrderStatus,
    { decidedById, message }: RideOrderDecision,
    limits: { messageMaxLength: number },
    now: Date,
  ): Result<void> {
    if (this.status !== "New") {
      return fail(ruleViolation("RIDE_ORDER_ALREADY_DECIDED", "Tilaus on jo käsitelty."));
    }
    const text = optionalText("message", "Viesti", message, limits.messageMaxLength);
    if (!text.ok) return text;
    this.props = { ...this.props, status, decidedById, decidedAt: now, message: text.value };
    return ok(undefined);
  }

  get id(): string {
    return this.props.id;
  }
  get status(): RideOrderStatus {
    return this.props.status;
  }
  get name(): string {
    return this.props.name;
  }
  get phone(): string {
    return this.props.phone;
  }
  get email(): Email {
    return this.props.email;
  }
  get pickupAddress(): string {
    return this.props.pickupAddress;
  }
  get destination(): string {
    return this.props.destination;
  }
  get pickupTime(): Date {
    return this.props.pickupTime;
  }
  get passengers(): number {
    return this.props.passengers;
  }
  get requestedVehicleId(): string | null {
    return this.props.requestedVehicleId;
  }
  get details(): string | null {
    return this.props.details;
  }
  get language(): Language {
    return this.props.language;
  }
  get ipAddress(): string {
    return this.props.ipAddress;
  }
  get device(): string {
    return this.props.device;
  }
  get consentAt(): Date {
    return this.props.consentAt;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
  get decidedById(): string | null {
    return this.props.decidedById;
  }
  get decidedAt(): Date | null {
    return this.props.decidedAt;
  }
  get message(): string | null {
    return this.props.message;
  }
  get responseSentAt(): Date | null {
    return this.props.responseSentAt;
  }
}

/** Numerot, välilyönnit, `+` ja `-` (009 O1). */
function validatePhone(raw: string, limits: RideOrderLimits): Result<string> {
  const phone = requiredText("phone", "Puhelinnumero", raw, limits.phoneMaxLength);
  if (!phone.ok) return phone;
  if (phone.value.length < limits.phoneMinLength) {
    const min = limits.phoneMinLength;
    return fail(
      ruleViolation("FIELD_INVALID", `Puhelinnumero on liian lyhyt (vähintään ${min} merkkiä).`, {
        field: "phone",
        reason: "tooShort",
        min,
      }),
    );
  }
  if (!/^[0-9 +-]+$/.test(phone.value)) {
    return fail(
      ruleViolation("FIELD_INVALID", "Puhelinnumerossa voi olla vain numeroita, +, - ja välejä.", {
        field: "phone",
        reason: "format",
      }),
    );
  }
  return phone;
}
