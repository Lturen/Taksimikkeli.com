import express, { type RequestHandler } from "express";

const YEAR_MS = 31_536_000 * 1000;

/**
 * Ladatut kuvat osoitteesta /kuvat (A88). Vaihdettu kuva saa aina uuden nimen (B11), joten selain
 * saa säilyttää tiedoston vuoden (rajapinta.md, Kuvien osoitteet).
 */
export function imageRoutes(uploadsDir: string): RequestHandler {
  return express.static(uploadsDir, {
    immutable: true,
    maxAge: YEAR_MS,
    index: false,
    redirect: false,
  });
}
