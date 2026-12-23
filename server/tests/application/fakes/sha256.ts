import { createHash } from "node:crypto";

/** Tiivistää salasanan kuten frontti (K3b): SHA-256, UTF-8, pienet heksamerkit. Vain testeihin. */
export function sha256(plain: string): string {
  return createHash("sha256").update(plain, "utf8").digest("hex");
}
