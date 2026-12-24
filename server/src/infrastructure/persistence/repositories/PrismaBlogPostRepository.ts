import { randomUUID } from "node:crypto";
import { BlogPost } from "../../../domain/blog/BlogPost.js";
import type { BlogPostRepository } from "../../../domain/ports/BlogPostRepository.js";
import { ok, type Result } from "../../../domain/shared/Result.js";
import type { BlogPost as BlogPostRow, Prisma } from "../generated/client.js";
import { fromImageColumns, isUuid, toImageColumns } from "./postgres.js";

const NEWEST_FIRST = { orderBy: [{ publishedAt: "desc" as const }, { id: "desc" as const }] };

/** Blogipostaukset PostgreSQL:ssä. */
export class PrismaBlogPostRepository implements BlogPostRepository {
  constructor(private readonly db: Prisma.TransactionClient) {}

  nextId(): string {
    return randomUUID();
  }

  async findByIdForUpdate(id: string): Promise<BlogPost | null> {
    if (!isUuid(id)) return null;
    await this.db.$queryRaw`SELECT id FROM blog_posts WHERE id = ${id}::uuid FOR UPDATE`;
    const row = await this.db.blogPost.findUnique({ where: { id } });
    return row ? toBlogPost(row) : null;
  }

  async findBySlug(slug: string): Promise<BlogPost | null> {
    const row = await this.db.blogPost.findUnique({ where: { slug } });
    return row ? toBlogPost(row) : null;
  }

  async listAll(): Promise<BlogPost[]> {
    return (await this.db.blogPost.findMany(NEWEST_FIRST)).map(toBlogPost);
  }

  async listPage({ page, pageSize }: { page: number; pageSize: number }) {
    const rows = await this.db.blogPost.findMany({
      ...NEWEST_FIRST,
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    return { items: rows.map(toBlogPost), total: await this.db.blogPost.count() };
  }

  async listSlugsStartingWith(prefix: string): Promise<string[]> {
    await this.lockNames();
    const rows = await this.db.blogPost.findMany({
      where: { slug: { startsWith: prefix } },
      select: { slug: true },
    });
    return rows.map((row) => row.slug);
  }

  async isImageFileNameTaken(imageFileName: string): Promise<boolean> {
    await this.lockNames();
    return (await this.db.blogPost.count({ where: { imageFileName } })) > 0;
  }

  async add(post: BlogPost): Promise<Result<void>> {
    await this.db.blogPost.create({ data: toRow(post) });
    return ok(undefined);
  }

  async save(post: BlogPost): Promise<Result<void>> {
    const { id, ...data } = toRow(post);
    await this.db.blogPost.update({ where: { id }, data });
    return ok(undefined);
  }

  async delete(id: string): Promise<void> {
    await this.db.blogPost.delete({ where: { id } });
  }

  /** Neuvoa-antava lukko: vapaata nimeä ei voi lukita rivinä, koska riviä ei vielä ole. */
  private async lockNames(): Promise<void> {
    await this.db
      .$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended('blog_posts.names', 0))`;
  }
}

function toRow(post: BlogPost): BlogPostRow {
  const { image, ...fields } = post.toProps();
  return { ...fields, ...toImageColumns(image) };
}

function toBlogPost(row: BlogPostRow): BlogPost {
  const { imageFileName, imageWidth, imageHeight, ...fields } = row;
  const image = fromImageColumns({ imageFileName, imageWidth, imageHeight });
  return BlogPost.restore({ ...fields, image });
}
