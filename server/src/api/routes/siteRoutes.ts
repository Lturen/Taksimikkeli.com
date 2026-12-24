import { Router } from "express";
import type { GetPost } from "../../application/blog/GetPost.js";
import type { ListPublicPosts } from "../../application/blog/ListPublicPosts.js";
import type { GetServiceBySlug } from "../../application/services/GetServiceBySlug.js";
import type { ListPublicServices } from "../../application/services/ListPublicServices.js";
import type { GetPublicSettings } from "../../application/site/GetPublicSettings.js";
import type { GetSitemap } from "../../application/site/GetSitemap.js";
import type { GetFrontPage } from "../../application/site/GetFrontPage.js";
import { toFrontPageResponse, toSitemapResponse } from "../contracts/siteContracts.js";
import { languageQuerySchema } from "../contracts/localizedContracts.js";
import { toPublicServiceResponse } from "../contracts/serviceContracts.js";
import { toPageResponse, toPublicBlogPostResponse } from "../contracts/blogContracts.js";
import { pageQuerySchema } from "../contracts/pageQuery.js";
import { sendViolation } from "../errors/sendViolation.js";
import { sendInvalidRequest } from "../middleware/errorHandler.js";

/** Julkinen sivusto /api/site ilman kirjautumista (B6). */
export function siteRoutes(deps: {
  listPublicPosts: ListPublicPosts;
  getPost: GetPost;
  getFrontPage: GetFrontPage;
  getSitemap: GetSitemap;
  listPublicServices: ListPublicServices;
  getServiceBySlug: GetServiceBySlug;
  timeZone: string;
}): Router {
  const router = Router();

  router.get("/home", async (req, res) => {
    const parsed = languageQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.getFrontPage.execute(parsed.data);
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(toFrontPageResponse(result.value, deps.timeZone));
  });

  router.get("/sitemap", async (_req, res) => {
    const result = await deps.getSitemap.execute();
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(toSitemapResponse(result.value, deps.timeZone));
  });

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

  router.get("/services", async (req, res) => {
    const parsed = languageQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.listPublicServices.execute(parsed.data);
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(result.value.map((s) => toPublicServiceResponse(s, deps.timeZone)));
  });

  router.get("/services/:slug", async (req, res) => {
    const parsed = languageQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.getServiceBySlug.execute({ slug: req.params.slug, ...parsed.data });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(toPublicServiceResponse(result.value, deps.timeZone));
  });

  return router;
}

/** Julkiset asetukset /api/settings (rajapinta.md). */
export function settingsRoutes(deps: { getPublicSettings: GetPublicSettings }): Router {
  const router = Router();
  router.get("/", async (_req, res) => {
    const result = await deps.getPublicSettings.execute();
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(result.value);
  });
  return router;
}
