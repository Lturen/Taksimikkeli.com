import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import type { Page } from "../shared/Page.js";
import { toBlogPostViews, type BlogPostView } from "./BlogPostView.js";

/** Riippuvuudet konstruktorissa. */
export interface ListPostsDeps {
  unitOfWork: UnitOfWork;
  settings: Settings;
}

/** Use case: postausten hallintalista kaikille kirjautuneille, uusin ensin (006 A15). */
export class ListPosts {
  constructor(private readonly deps: ListPostsDeps) {}

  async execute(command: {
    currentUser: CurrentUser;
    page: number;
  }): Promise<Result<Page<BlogPostView>>> {
    const { unitOfWork, settings } = this.deps;
    const page = { page: command.page, pageSize: settings.blogPageSize };
    return unitOfWork.run(async (repos) => {
      const { items, total } = await repos.blogPosts.listPage(page);
      const views = await toBlogPostViews(repos, items, command.currentUser, settings.companyName);
      return ok({ items: views, ...page, total });
    });
  }
}
