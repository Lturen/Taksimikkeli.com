import type { ErrorRequestHandler, Response } from "express";
import type { Logger } from "../../domain/ports/Logger.js";

/** 400 INVALID_REQUEST ilman pyynnön sisältöä vastauksessa (001 H4, H6). */
export function sendInvalidRequest(res: Response): Response {
  return res.status(400).json({ code: "INVALID_REQUEST", message: "Virheellinen pyyntö." });
}

/**
 * Viimeinen virheenkäsittelijä. Rikkinäinen JSON on virheellinen pyyntö; muu on 500.
 * Lokiin kirjataan vain virheen tyyppi ja viesti, ei pyynnön runkoa (kielto 9).
 */
export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (err: unknown, _req, res, _next) => {
    if (isBodyParseError(err)) {
      sendInvalidRequest(res);
      return;
    }
    logger.error("Käsittelemätön virhe", {
      name: err instanceof Error ? err.name : typeof err,
      message: err instanceof Error ? err.message : "",
    });
    res.status(500).json({ code: "INTERNAL_ERROR", message: "Palvelimella tapahtui virhe." });
  };
}

function isBodyParseError(err: unknown): boolean {
  return (
    typeof err === "object" && err !== null && "type" in err && err.type === "entity.parse.failed"
  );
}
