import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Language } from "../../domain/shared/Language.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import { lastChangedAt } from "../services/ServiceView.js";

/** Sivukartan tiedot, joista frontend muodostaa `sitemap.xml`:n (P8, 010 O9). */
export interface SitemapView {
  services: { slug: string; updatedAt: Date }[];
  blogPosts: { slug: string; language: Language; updatedAt: Date }[];
}

/** Riippuvuudet konstruktorissa. */
export interface GetSitemapDeps {
  unitOfWork: UnitOfWork;
}

/** Use case: näkyvät palvelut ja kaikki postaukset hakukoneille. */
export class GetSitemap {
  constructor(private readonly deps: GetSitemapDeps) {}

  async execute(): Promise<Result<SitemapView>> {
    return this.deps.unitOfWork.run(async (repos) => {
      const services = await repos.services.listInOrder();
      const posts = await repos.blogPosts.listAll();
      return ok({
        services: services
          .filter((s) => s.visible)
          .map((s) => ({ slug: s.slug, updatedAt: lastChangedAt(s) })),
        blogPosts: posts.map((p) => ({
          slug: p.slug,
          language: p.language,
          updatedAt: p.editedAt ?? p.publishedAt,
        })),
      });
    });
  }
}
