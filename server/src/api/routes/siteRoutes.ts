import { Router } from "express";
import type { GetPost } from "../../application/blog/GetPost.js";
import type { ListPublicPosts } from "../../application/blog/ListPublicPosts.js";
import { toPageResponse, toPublicBlogPostResponse } from "../contracts/blogContracts.js";
import { pageQuerySchema } from "../contracts/pageQuery.js";
import { sendViolation } from "../errors/sendViolation.js";
import { sendInvalidRequest } from "../middleware/errorHandler.js";

/** Julkinen sivusto /api/site ilman kirjautumista (B6). Täydentyy spekseissä 007, 008 ja 010. */
export function siteRoutes(deps: {
  listPublicPosts: ListPublicPosts;
  getPost: GetPost;
  timeZone: string;
}): Router {
  const router = Router();

  router.get("/blog", async (req, res) => {
    const parsed = pageQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.listPublicPosts.execute({ page: parsed.data.page });
    if (!result.ok) return sendViolation(res, result.error);
    return res
      .status(200)
      .json(toPageResponse(result.value, (post) => toPublicBlogPostResponse(post, deps.timeZone)));
  });

  router.get("/blog/:slug", async (req, res) => {
    const result = await deps.getPost.execute({ slug: req.params.slug });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(toPublicBlogPostResponse(result.value, deps.timeZone));
  });

  return router;
}
