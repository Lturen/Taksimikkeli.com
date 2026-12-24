import type { Request, RequestHandler } from "express";
import multer from "multer";
import { imageTooLarge } from "../../domain/blog/Image.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import { sendViolation } from "../errors/sendViolation.js";
import { sendInvalidRequest } from "./errorHandler.js";

/**
 * Kuvallinen lomake (rajapinta.md, Kuvalliset lomakkeet): `data` ja enintään yksi `image`.
 * Tiedosto pidetään muistissa. Raja katkaisee liian suuren latauksen; tarkan koon tarkistaa Domain.
 */
export function imageForm(imageMaxBytes: number): RequestHandler {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: imageMaxBytes + 1 },
  }).array("image", 1);

  return (req, res, next) => {
    upload(req, res, (error: unknown) => {
      if (error === undefined || error === null) return next();
      if (!(error instanceof multer.MulterError)) return sendInvalidRequest(res);
      if (error.code === "LIMIT_FILE_SIZE") return sendViolation(res, imageTooLarge(imageMaxBytes));
      if (error.code === "LIMIT_UNEXPECTED_FILE" && error.field === "image") {
        return sendViolation(res, ruleViolation("TOO_MANY_IMAGES", "Kuvia voi olla vain yksi."));
      }
      return sendInvalidRequest(res);
    });
  };
}

/** Lomakkeen `data` jäsennettynä. `undefined`, jos se puuttuu tai ei ole JSON:ia. */
export function formData(req: Request): unknown {
  const body = req.body as { data?: unknown } | undefined;
  if (typeof body?.data !== "string") return undefined;
  try {
    return JSON.parse(body.data);
  } catch {
    return undefined;
  }
}

/** Lähetetty kuva tai `null`. */
export function formImage(req: Request): Uint8Array | null {
  return (Array.isArray(req.files) ? req.files[0]?.buffer : undefined) ?? null;
}
