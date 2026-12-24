import type { Announcement } from "../../../src/domain/announcements/Announcement.js";
import type { BlogPost } from "../../../src/domain/blog/BlogPost.js";
import type { Note } from "../../../src/domain/notes/Note.js";
import type { AnnouncementRepository } from "../../../src/domain/ports/AnnouncementRepository.js";
import type { BlogPostRepository } from "../../../src/domain/ports/BlogPostRepository.js";
import type { NoteRepository } from "../../../src/domain/ports/NoteRepository.js";
import type { RideOrderRepository } from "../../../src/domain/ports/RideOrderRepository.js";
import type { ServiceOfferingRepository } from "../../../src/domain/ports/ServiceOfferingRepository.js";
import type { ShiftRepository } from "../../../src/domain/ports/ShiftRepository.js";
import type { RideOrder } from "../../../src/domain/rideOrders/RideOrder.js";
import type { ServiceOffering } from "../../../src/domain/services/ServiceOffering.js";
import { fail, ok, type Result } from "../../../src/domain/shared/Result.js";
import { ruleViolation } from "../../../src/domain/shared/RuleViolation.js";
import type { TimeRange } from "../../../src/domain/shared/TimeRange.js";
import type { Shift } from "../../../src/domain/shifts/Shift.js";

/**
 * Speksien 005–011 repositoriot muistissa. Metodit ovat ehdotus porttien sisällöksi: portti kirjoitetaan
 * speksin mukana, ja tarpeeton metodi poistetaan molemmista.
 *
 * Entiteetit importataan vain tyyppeinä, jotta speksien 001–004 testit toimivat ennen kuin niitä on.
 */

interface Entity {
  readonly id: string;
  toProps(): unknown;
}

/** Tallentaa kopion kuten tietokanta: entiteetin muutos ei näy ennen tallennusta. */
class Store<T extends Entity> {
  private readonly rows = new Map<string, T>();
  private sequence = 0;

  constructor(private readonly idPrefix: string) {}

  nextId(): string {
    this.sequence += 1;
    return `${this.idPrefix}0000000-0000-4000-8000-${String(this.sequence).padStart(12, "0")}`;
  }

  async findById(id: string): Promise<T | null> {
    const row = this.rows.get(id);
    return row ? copy(row) : null;
  }

  async findByIdForUpdate(id: string): Promise<T | null> {
    return this.findById(id);
  }

  async add(entity: T): Promise<Result<void>> {
    this.rows.set(entity.id, copy(entity));
    return ok(undefined);
  }

  async save(entity: T): Promise<Result<void>> {
    return this.add(entity);
  }

  async delete(id: string): Promise<void> {
    this.rows.delete(id);
  }

  /** Kaikki rivit luontijärjestyksessä. */
  all(): T[] {
    return [...this.rows.values()].map(copy);
  }
}

/** Kopio entiteetin omalla staattisella `restore`-metodilla (arkkitehtuuri.md, Konventiot). */
function copy<T extends Entity>(entity: T): T {
  const { restore } = entity.constructor as unknown as { restore(props: unknown): T };
  return restore.call(entity.constructor, entity.toProps());
}

const byTime = (a: Date, b: Date) => a.getTime() - b.getTime();

/** Vuorot muistissa. */
export class InMemoryShiftRepository extends Store<Shift> implements ShiftRepository {
  constructor() {
    super("3");
  }

  /** Auton vuorot, jotka leikkaavat aikaväliä (V2, V8). `exceptId` on muokattava vuoro itse. */
  async findOverlappingForVehicle(id: string, range: TimeRange, exceptId?: string) {
    return (await this.listOverlapping(range)).filter(
      (s) => s.vehicleId === id && s.id !== exceptId,
    );
  }

  /** Kuljettajan vuorot, jotka leikkaavat aikaväliä (V3, V8). */
  async findOverlappingForDriver(id: string, range: TimeRange, exceptId?: string) {
    return (await this.listOverlapping(range)).filter(
      (s) => s.driverId === id && s.id !== exceptId,
    );
  }

  /** Kaikki aikaväliä leikkaavat vuorot alkamisajan mukaan (005 A12). */
  async listOverlapping(range: TimeRange): Promise<Shift[]> {
    return this.sorted().filter((s) => s.range.overlaps(range));
  }

  /** Vuorot, jotka ovat nyt kesken (005 A15). */
  async listOngoing(now: Date): Promise<Shift[]> {
    return this.sorted().filter((s) => s.range.startsAt <= now && now < s.range.endsAt);
  }

  /** Auton vuorot, jotka eivät ole päättyneet (C5). */
  async listNotEndedForVehicle(vehicleId: string, now: Date): Promise<Shift[]> {
    return this.sorted().filter((s) => s.vehicleId === vehicleId && now < s.range.endsAt);
  }

  /** Poistaa kuljettajan vuorot, jotka eivät ole alkaneet (K8). */
  async deleteUpcomingForDriver(driverId: string, now: Date): Promise<void> {
    for (const s of this.all()) {
      if (s.driverId === driverId && s.range.startsAt > now) await this.delete(s.id);
    }
  }

  private sorted(): Shift[] {
    return this.all().sort((a, b) => byTime(a.range.startsAt, b.range.startsAt));
  }
}

/** Muistiinpanojen rajaus (011 O9). Päivät on muutettu hetkiksi portilla `LocalTime`. */
export interface NoteFilter {
  vehicleId?: string;
  /** Luontihetki välillä `[createdFrom, createdBefore)` tai liitetty päivä välillä `[from, to]`. */
  period?: { createdFrom: Date; createdBefore: Date; from: string; to: string };
}

/** Muistiinpanot muistissa. Listat uusin ensin. */
export class InMemoryNoteRepository extends Store<Note> implements NoteRepository {
  constructor() {
    super("4");
  }

  async listPage(filter: NoteFilter, page: { page: number; pageSize: number }) {
    const { vehicleId, period } = filter;
    const found = this.newestFirst().filter(
      (n) =>
        (vehicleId === undefined || n.vehicleId === vehicleId) &&
        (period === undefined ||
          (period.createdFrom <= n.createdAt && n.createdAt < period.createdBefore) ||
          (n.date !== null && period.from <= n.date && n.date <= period.to)),
    );
    return slicePage(found, page);
  }

  async listForVehicles(ids: readonly string[]): Promise<Note[]> {
    return this.newestFirst().filter((n) => n.vehicleId !== null && ids.includes(n.vehicleId));
  }

  async listForShifts(ids: readonly string[]): Promise<Note[]> {
    return this.newestFirst().filter((n) => n.shiftId !== null && ids.includes(n.shiftId));
  }

  /** Päiville `from`–`to` liitetyt, molemmat päät mukaan lukien. */
  async listForDates(from: string, to: string): Promise<Note[]> {
    return this.newestFirst().filter((n) => n.date !== null && from <= n.date && n.date <= to);
  }

  /** Vuoron poisto irrottaa muistiinpanot, kuten tietokannan `ON DELETE SET NULL` (M7). */
  async detachShift(shiftId: string): Promise<void> {
    for (const note of this.all()) {
      if (note.shiftId !== shiftId) continue;
      note.detachShift();
      await this.save(note);
    }
  }

  private newestFirst(): Note[] {
    return this.all()
      .reverse()
      .sort((a, b) => byTime(b.createdAt, a.createdAt));
  }
}

/** Blogipostaukset muistissa. Osoitetunnus on uniikki (B12). */
export class InMemoryBlogPostRepository extends Store<BlogPost> implements BlogPostRepository {
  constructor() {
    super("5");
  }

  async listPage(page: { page: number; pageSize: number }) {
    return slicePage(this.newestFirst(), page);
  }

  async listAll(): Promise<BlogPost[]> {
    return this.newestFirst();
  }

  async findBySlug(slug: string): Promise<BlogPost | null> {
    return this.all().find((p) => p.slug === slug) ?? null;
  }

  /** Käytössä olevat tunnukset, jotka alkavat annetulla (vapaan numeron valintaan). */
  async listSlugsStartingWith(prefix: string): Promise<string[]> {
    return this.all()
      .map((p) => p.slug)
      .filter((slug) => slug.startsWith(prefix));
  }

  async isImageFileNameTaken(fileName: string): Promise<boolean> {
    return this.all().some((p) => p.image?.fileName === fileName);
  }

  private newestFirst(): BlogPost[] {
    return this.all()
      .reverse()
      .sort((a, b) => byTime(b.publishedAt, a.publishedAt));
  }
}

/** Palvelut muistissa. Suomenkielinen otsikko on uniikki kuten tietokannassa (P4). */
export class InMemoryServiceOfferingRepository
  extends Store<ServiceOffering>
  implements ServiceOfferingRepository
{
  constructor() {
    super("6");
  }

  /** Kaikki palvelut järjestysnumeron mukaan, myös piilotetut. */
  async listInOrder(): Promise<ServiceOffering[]> {
    return this.all().sort((a, b) => a.position - b.position);
  }

  async findBySlug(slug: string): Promise<ServiceOffering | null> {
    return this.all().find((s) => s.slug === slug) ?? null;
  }

  async listInOrderForUpdate(): Promise<ServiceOffering[]> {
    return this.listInOrder();
  }

  async findByFinnishTitle(title: string): Promise<ServiceOffering | null> {
    return this.all().find((s) => s.title.fi.toLowerCase() === title.toLowerCase()) ?? null;
  }

  async listSlugsStartingWith(prefix: string): Promise<string[]> {
    return this.all()
      .map((s) => s.slug)
      .filter((slug) => slug.startsWith(prefix));
  }

  async isImageFileNameTaken(fileName: string): Promise<boolean> {
    return this.all().some((s) => s.image?.fileName === fileName);
  }

  override async add(service: ServiceOffering): Promise<Result<void>> {
    const same = await this.findByFinnishTitle(service.title.fi);
    if (same !== null && same.id !== service.id) {
      return fail(ruleViolation("SERVICE_TITLE_TAKEN", "Samanniminen palvelu on jo olemassa."));
    }
    return super.add(service);
  }
}

/** Ilmoitukset muistissa. */
export class InMemoryAnnouncementRepository
  extends Store<Announcement>
  implements AnnouncementRepository
{
  constructor() {
    super("7");
  }

  /** Uusin ensin Näkyy alkaen -ajan mukaan, sama aika: myöhemmin luotu ensin (008 O3). */
  async listNewestFirst(): Promise<Announcement[]> {
    return this.all()
      .reverse()
      .sort((a, b) => byTime(b.visibleFrom, a.visibleFrom) || byTime(b.createdAt, a.createdAt));
  }
}

/** Kyytitilaukset muistissa. */
export class InMemoryRideOrderRepository extends Store<RideOrder> implements RideOrderRepository {
  constructor() {
    super("8");
  }

  async listAll(): Promise<RideOrder[]> {
    return this.all();
  }

  /** IP-osoitteen tilausten luontiajat annetun hetken jälkeen, vanhin ensin (R6). */
  async listCreatedAtByIpSince(ipAddress: string, since: Date): Promise<Date[]> {
    return this.all()
      .filter((o) => o.ipAddress === ipAddress && o.createdAt > since)
      .map((o) => o.createdAt)
      .sort(byTime);
  }

  /** Poistaa hetkellä `limit` tai aiemmin luodut ja palauttaa niiden määrän (R10). */
  async deleteCreatedAtOrBefore(limit: Date): Promise<number> {
    const old = this.all().filter((o) => o.createdAt <= limit);
    for (const order of old) await this.delete(order.id);
    return old.length;
  }
}

function slicePage<T>(items: T[], { page, pageSize }: { page: number; pageSize: number }) {
  return { items: items.slice((page - 1) * pageSize, page * pageSize), total: items.length };
}
