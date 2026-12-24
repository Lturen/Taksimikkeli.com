import type { Request } from "express";

/** Selaimen tunnisteen enimmäispituus. Otsikko tulee kävijältä, joten sen pituutta ei voi luottaa. */
const DEVICE_MAX_LENGTH = 500;

/**
 * Pyynnön IP-osoite ja selain (R5). Osoite tulee nginxin otsikosta vain, kun TRUST_PROXY on päällä
 * (kielto 13).
 */
export function clientInfo(req: Request): { ipAddress: string; device: string } {
  return {
    ipAddress: req.ip ?? "",
    device: (req.get("user-agent") ?? "").slice(0, DEVICE_MAX_LENGTH),
  };
}
