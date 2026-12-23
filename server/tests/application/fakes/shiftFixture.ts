import { CreateShift } from "../../../src/application/shifts/CreateShift.js";
import type { User } from "../../../src/domain/users/User.js";
import type { Settings } from "../../../src/domain/ports/Settings.js";
import { at, ContentFixture, valueOf } from "./contentFixture.js";
import { testSettings } from "./testSettings.js";

export interface ShiftInput {
  driverId: string;
  vehicleId: string;
  startsAt: Date;
  endsAt: Date;
  info?: string | null;
}

/** Lähtötila vuorojen testeille: nyt on ma 4.1.2027 klo 12, kaksi kuljettajaa ja kaksi autoa. */
export class ShiftFixture extends ContentFixture {
  mikko!: User;
  matti!: User;
  liisa!: User;
  mercedes!: string;
  caddy!: string;

  static async start(settings: Partial<Settings> = {}): Promise<ShiftFixture> {
    const f = new ShiftFixture("2027-01-04T12:00:00+02:00", testSettings(settings));
    const staff = await f.seedStaff();
    f.mikko = staff.mikko;
    f.matti = staff.matti;
    f.liisa = await f.seedLiisa();
    f.mercedes = await f.createId(f.mikko, { name: "Mercedes" });
    f.caddy = await f.createId(f.mikko, {
      name: "Caddy",
      registrationNumber: "XYZ-1",
      taxiNumber: "2",
    });
    return f;
  }

  /** Matin vuoro Mercedeksellä ma 14–18, jota testi muuttaa. */
  input(overrides: Partial<ShiftInput> = {}): ShiftInput {
    return {
      driverId: this.matti.id,
      vehicleId: this.mercedes,
      startsAt: at("14:00"),
      endsAt: at("18:00"),
      ...overrides,
    };
  }

  createShift(overrides: Partial<ShiftInput> = {}, actor: User = this.mikko) {
    return new CreateShift(this.deps).execute({
      currentUser: this.actor(actor),
      ...this.input(overrides),
    });
  }

  async shiftId(overrides: Partial<ShiftInput> = {}): Promise<string> {
    return valueOf(await this.createShift(overrides)).id;
  }

  /** Vuoro, joka luotiin aamulla kello 6 ja joka on nyt kesken (ma 8–16). */
  async ongoingShiftId(overrides: Partial<ShiftInput> = {}): Promise<string> {
    const now = this.clock.now();
    this.clock.set("2027-01-04T06:00:00+02:00");
    const id = await this.shiftId({ startsAt: at("08:00"), endsAt: at("16:00"), ...overrides });
    this.clock.set(now.toISOString());
    return id;
  }
}
