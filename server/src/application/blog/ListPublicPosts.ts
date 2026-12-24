import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { Page } from "../shared/Page.js";
import { toPublicBlogPostViews, type PublicBlogPostView } from "./BlogPostView.js";

/** Riippuvuudet konstruktorissa. */
export interface ListPublicPostsDeps {
  unitOfWork: UnitOfWork;
  settings: Settings;
}

/** Use case: blogi sivustolla kenelle tahansa, uusin ensin (B6, 006 O2). */
export class ListPublicPosts {
  constructor(private readonly deps: ListPublicPostsDeps) {}

  async execute(command: { page: number }): Promise<Result<Page<PublicBlogPostView>>> {
    const { unitOfWork, settings } = this.deps;
    const page = { page: command.page, pageSize: settings.blogPageSize };
    return unitOfWork.run(async (repos) => {
      const { items, total } = await repos.blogPosts.listPage(page);
      const views = await toPublicBlogPostViews(repos, items, settings.companyName);
      return ok({ items: views, ...page, total });
    });
  }
}
