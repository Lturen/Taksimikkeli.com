import { randomUUID } from "node:crypto";
import { Announcement } from "../../../domain/announcements/Announcement.js";
import type { AnnouncementRepository } from "../../../domain/ports/AnnouncementRepository.js";
import { LocalizedText } from "../../../domain/shared/LocalizedText.js";
import { ok, type Result } from "../../../domain/shared/Result.js";
import type { Announcement as AnnouncementRow, Prisma } from "../generated/client.js";
import { isUuid } from "./postgres.js";

/** Ilmoitukset PostgreSQL:ssä. */
export class PrismaAnnouncementRepository implements AnnouncementRepository {
  constructor(private readonly db: Prisma.TransactionClient) {}

  nextId(): string {
    return randomUUID();
  }

  async findByIdForUpdate(id: string): Promise<Announcement | null> {
    if (!isUuid(id)) return null;
    await this.db.$queryRaw`SELECT id FROM announcements WHERE id = ${id}::uuid FOR UPDATE`;
    const row = await this.db.announcement.findUnique({ where: { id } });
    return row ? toAnnouncement(row) : null;
  }

  async listNewestFirst(): Promise<Announcement[]> {
    const rows = await this.db.announcement.findMany({
      orderBy: [{ visibleFrom: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    });
    return rows.map(toAnnouncement);
  }

  async add(announcement: Announcement): Promise<Result<void>> {
    await this.db.announcement.create({ data: toRow(announcement) });
    return ok(undefined);
  }

  async save(announcement: Announcement): Promise<Result<void>> {
    const { id, ...data } = toRow(announcement);
    await this.db.announcement.update({ where: { id }, data });
    return ok(undefined);
  }

  async delete(id: string): Promise<void> {
    await this.db.announcement.delete({ where: { id } });
  }
}

function toRow(announcement: Announcement): AnnouncementRow {
  const { title, content, ...fields } = announcement.toProps();
  return {
    ...fields,
    titleFi: title.fi,
    titleEn: title.en,
    contentFi: content.fi,
    contentEn: content.en,
  };
}

function toAnnouncement(row: AnnouncementRow): Announcement {
  const { titleFi, titleEn, contentFi, contentEn, ...fields } = row;
  return Announcement.restore({
    ...fields,
    title: LocalizedText.restore({ fi: titleFi, en: titleEn }),
    content: LocalizedText.restore({ fi: contentFi, en: contentEn }),
  });
}
