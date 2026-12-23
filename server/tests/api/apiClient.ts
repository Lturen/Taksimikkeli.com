import request from "supertest";
import { sha256 } from "../application/fakes/sha256.js";
import type { TestApp } from "./testApp.js";

export type Method = "get" | "post" | "put" | "delete";

export const MIKKO = "mikko@taksimikkeli.com";
export const ARTO = "arto@taksimikkeli.com";
export const MATTI = "matti@taksimikkeli.com";
export const LIISA = "liisa@taksimikkeli.com";
export const UNKNOWN_ID = "00000000-0000-4000-8000-000000000999";

const PASSWORD = "Taksi-2026";

/** Kuva multipart-pyyntöön (rajapinta.md, Kuvalliset lomakkeet). */
export interface ImagePart {
  bytes: Buffer;
  fileName?: string;
}

/**
 * Pyynnöt eri käyttäjinä. Kirjautuu itse ja uudestaan aina, kun testin kello on siirtynyt,
 * jotta access-tokenin 15 minuuttia ei häiritse testejä, joissa aikaa siirretään.
 */
export class ApiClient {
  private readonly tokens = new Map<string, string>();

  constructor(private readonly t: TestApp) {}

  /** Kaksi SuperAdminia (Mikko, Arto) ja kaksi työntekijää (Matti, Liisa). */
  async seedStaff(): Promise<void> {
    this.tokens.clear();
    const people = [
      { email: MIKKO, name: "Mikko Muttilainen", role: "SuperAdmin" },
      { email: ARTO, name: "Arto Aho", role: "SuperAdmin" },
      { email: MATTI, name: "Matti Virtanen", role: "Admin" },
      { email: LIISA, name: "Liisa Laine", role: "Admin" },
    ] as const;
    for (const person of people) await this.t.seedUser({ ...person, password: PASSWORD });
  }

  async idOf(email: string): Promise<string> {
    const user = await this.t.findUser(email);
    if (!user) throw new Error(`Käyttäjää ei ole: ${email}`);
    return user.id;
  }

  /** JSON-pyyntö. `as` on käyttäjän sähköposti tai `null` (kirjautumaton). */
  async call(
    as: string | null,
    method: Method,
    path: string,
    body?: object,
    headers: Record<string, string> = {},
  ) {
    const token = as === null ? null : await this.tokenOf(as);
    const req = request(this.t.app)[method](path).set(headers);
    if (token !== null) req.set("Authorization", `Bearer ${token}`);
    return body === undefined ? req : req.send(body);
  }

  /** Lomake, jossa on `data` ja 0–n kuvaa. */
  async form(
    as: string | null,
    method: "post" | "put",
    path: string,
    data: object,
    images: ImagePart[] = [],
  ) {
    const token = as === null ? null : await this.tokenOf(as);
    const req = request(this.t.app)[method](path);
    if (token !== null) req.set("Authorization", `Bearer ${token}`);
    req.field("data", JSON.stringify(data));
    for (const { bytes, fileName } of images)
      req.attach("image", bytes, fileName ?? "IMG_2041.jpg");
    return req;
  }

  /** Onnistunut pyyntö, jonka vastauksen runko palautetaan. Kaataa testin selkeällä viestillä. */
  async ok(as: string | null, method: Method, path: string, body?: object) {
    return bodyOf(await this.call(as, method, path, body), `${method} ${path}`);
  }

  async okForm(
    as: string,
    method: "post" | "put",
    path: string,
    data: object,
    images: ImagePart[] = [],
  ) {
    return bodyOf(await this.form(as, method, path, data, images), `${method} ${path}`);
  }

  private async tokenOf(email: string): Promise<string> {
    const key = `${email} ${this.t.clock.now().toISOString()}`;
    const known = this.tokens.get(key);
    if (known !== undefined) return known;
    const res = await request(this.t.app)
      .post("/api/auth/login")
      .send({ email, password: sha256(PASSWORD) });
    if (res.status !== 200) throw new Error(`Testin kirjautuminen epäonnistui: ${res.status}`);
    this.tokens.set(key, res.body.accessToken);
    return res.body.accessToken;
  }
}

function bodyOf(res: request.Response, what: string) {
  if (res.status >= 300) {
    throw new Error(`${what} → ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body;
}
