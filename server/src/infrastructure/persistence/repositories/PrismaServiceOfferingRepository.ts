import { randomUUID } from "node:crypto";
import type { ServiceOfferingRepository } from "../../../domain/ports/ServiceOfferingRepository.js";
import { ServiceOffering } from "../../../domain/services/ServiceOffering.js";
import { serviceTitleTaken } from "../../../domain/services/serviceViolations.js";
import { LocalizedText } from "../../../domain/shared/LocalizedText.js";
import { fail, ok, type Result } from "../../../domain/shared/Result.js";
import type { Prisma, ServiceOffering as ServiceOfferingRow } from "../generated/client.js";
import { fromImageColumns, isUniqueViolation, isUuid, toImageColumns } from "./postgres.js";

const IN_ORDER = { orderBy: [{ position: "asc" as const }, { createdAt: "asc" as const }] };

/** Palvelut PostgreSQL:ssä. Otsikon uniikkius (P4) on migraatiossa `palvelut` käsin SQL:nä. */
export class PrismaServiceOfferingRepository implements ServiceOfferingRepository {
  constructor(private readonly db: Prisma.TransactionClient) {}

  nextId(): string {
    return randomUUID();
  }

  async findByIdForUpdate(id: string): Promise<ServiceOffering | null> {
    if (!isUuid(id)) return null;
    await this.db.$queryRaw`SELECT id FROM services WHERE id = ${id}::uuid FOR UPDATE`;
    const row = await this.db.serviceOffering.findUnique({ where: { id } });
    return row ? toService(row) : null;
  }

  async findBySlug(slug: string): Promise<ServiceOffering | null> {
    const row = await this.db.serviceOffering.findUnique({ where: { slug } });
    return row ? toService(row) : null;
  }

  async findByFinnishTitle(title: string): Promise<ServiceOffering | null> {
    await this.lock();
    const [found] = await this.db.$queryRaw<{ id: string }[]>`
      SELECT id FROM services WHERE lower(title_fi) = lower(${title})`;
    if (found === undefined) return null;
    const row = await this.db.serviceOffering.findUnique({ where: { id: found.id } });
    return row ? toService(row) : null;
  }

  async listInOrder(): Promise<ServiceOffering[]> {
    return (await this.db.serviceOffering.findMany(IN_ORDER)).map(toService);
  }

  async listInOrderForUpdate(): Promise<ServiceOffering[]> {
    await this.lock();
    await this.db.$queryRaw`SELECT id FROM services ORDER BY id FOR UPDATE`;
    return this.listInOrder();
  }

  async listSlugsStartingWith(prefix: string): Promise<string[]> {
    await this.lock();
    const rows = await this.db.serviceOffering.findMany({
      where: { slug: { startsWith: prefix } },
      select: { slug: true },
    });
    return rows.map((row) => row.slug);
  }

  async isImageFileNameTaken(imageFileName: string): Promise<boolean> {
    await this.lock();
    return (await this.db.serviceOffering.count({ where: { imageFileName } })) > 0;
  }

  async add(service: ServiceOffering): Promise<Result<void>> {
    return uniqueTitle(this.db.serviceOffering.create({ data: toRow(service) }));
  }

  async save(service: ServiceOffering): Promise<Result<void>> {
    const { id, ...data } = toRow(service);
    return uniqueTitle(this.db.serviceOffering.update({ where: { id }, data }));
  }

  async delete(id: string): Promise<void> {
    await this.db.serviceOffering.delete({ where: { id } });
  }

  /** Neuvoa-antava lukko: vapaata nimeä ei voi lukita rivinä, koska riviä ei vielä ole. */
  private async lock(): Promise<void> {
    await this.db.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended('services.names', 0))`;
  }
}

function toRow(service: ServiceOffering): ServiceOfferingRow {
  const { title, description, image, imageAlt, ...fields } = service.toProps();
  return {
    ...fields,
    titleFi: title.fi,
    titleEn: title.en,
    descriptionFi: description.fi,
    descriptionEn: description.en,
    ...toImageColumns(image),
    imageAltFi: imageAlt?.fi ?? null,
    imageAltEn: imageAlt?.en ?? null,
  };
}

function toService(row: ServiceOfferingRow): ServiceOffering {
  const { id, slug, position, visible, nextImageNumber, createdAt, editedAt } = row;
  return ServiceOffering.restore({
    id,
    slug,
    position,
    visible,
    nextImageNumber,
    createdAt,
    editedAt,
    title: LocalizedText.restore({ fi: row.titleFi, en: row.titleEn }),
    description: LocalizedText.restore({ fi: row.descriptionFi, en: row.descriptionEn }),
    image: fromImageColumns(row),
    imageAlt:
      row.imageAltFi === null
        ? null
        : LocalizedText.restore({ fi: row.imageAltFi, en: row.imageAltEn }),
  });
}

/** Muuttaa uniikin indeksin virheen samaksi hylkäykseksi kuin P4:n tarkistus (007 H6). */
async function uniqueTitle(write: Promise<unknown>): Promise<Result<void>> {
  try {
    await write;
    return ok(undefined);
  } catch (error) {
    if (isUniqueViolation(error, "title_fi")) return fail(serviceTitleTaken());
    throw error;
  }
}
