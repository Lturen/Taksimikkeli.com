import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import { blogPostNotFound } from "./blogPostRules.js";
import { toPublicBlogPostViews, type PublicBlogPostView } from "./BlogPostView.js";

/** Riippuvuudet konstruktorissa. */
export interface GetPostDeps {
  unitOfWork: UnitOfWork;
  settings: Settings;
}

/** Use case: yksi postaus sivustolla osoitetunnuksella (B6, B12). */
export class GetPost {
  constructor(private readonly deps: GetPostDeps) {}

  async execute(command: { slug: string }): Promise<Result<PublicBlogPostView>> {
    const { unitOfWork, settings } = this.deps;
    return unitOfWork.run(async (repos) => {
      const post = await repos.blogPosts.findBySlug(command.slug);
      if (post === null) return blogPostNotFound();
      const [view] = await toPublicBlogPostViews(repos, [post], settings.companyName);
      return ok(view as PublicBlogPostView);
    });
  }
}
