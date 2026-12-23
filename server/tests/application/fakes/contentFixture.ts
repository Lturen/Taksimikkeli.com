import type { Result } from "../../../src/domain/shared/Result.js";
import type { User } from "../../../src/domain/users/User.js";
import { FakeImageStore } from "./FakeImageStore.js";
import { helsinkiTime } from "./helsinkiTime.js";
import { RecordingEmailSender } from "./RecordingEmailSender.js";
import { RecordingLogger } from "./RecordingLogger.js";
import { VehicleFixture } from "./vehicleFixture.js";

/** Hetki ma 4.1.2027 (tai muu päivä) Suomen ajassa. */
export const at = (time: string, date = "2027-01-04"): Date => new Date(`${date}T${time}:00+02:00`);

/** Yhteinen lähtötila speksien 005–011 use case -testeille. */
export class ContentFixture extends VehicleFixture {
  readonly emails = new RecordingEmailSender();
  readonly images = new FakeImageStore();
  readonly logger = new RecordingLogger();

  /** Kaikki riippuvuudet. Use case ottaa näistä konstruktorissa ne, jotka se tarvitsee. */
  readonly deps = {
    unitOfWork: this.uow,
    clock: this.clock,
    settings: this.settings,
    localTime: helsinkiTime,
    emailSender: this.emails,
    imageStore: this.images,
    logger: this.logger,
  };

  /** Lisää toisen työntekijän. */
  seedLiisa(): Promise<User> {
    return this.seedUser({ email: "liisa@taksimikkeli.com", name: "Liisa Laine" });
  }
}

/** Onnistuneen tuloksen arvo. Kaataa testin selkeällä viestillä, jos sääntö hylkäsi. */
export function valueOf<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(`Hylättiin: ${result.error.code} ${result.error.message}`);
  return result.value;
}

/** Hylkäyksen koodi, tai "OK", jos tulos onnistui. */
export function codeOf(result: Result<unknown>): string {
  return result.ok ? "OK" : result.error.code;
}
