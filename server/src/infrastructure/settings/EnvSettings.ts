import type { Settings } from "../../domain/ports/Settings.js";

/** Palvelimen asetukset, joita säännöt eivät tarvitse (asetukset.md, Palvelin ja ympäristö). */
export interface ServerConfig {
  nodeEnv: "development" | "test" | "production";
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  publicSiteUrl: string;
  trustProxy: boolean;
  timeZone: string;
  bcryptCost: number;
}

/** Kaikki asetukset: säännöille (`Settings`-portti) ja palvelimelle. */
export interface AppConfig {
  settings: Settings;
  server: ServerConfig;
}

/** Virheelliset asetukset. Viestissä on vain avainten nimet ja syyt, ei arvoja. */
export class ConfigError extends Error {
  constructor(readonly problems: string[]) {
    super(`Virheelliset asetukset:\n${problems.map((p) => `- ${p}`).join("\n")}`);
    this.name = "ConfigError";
  }
}

/**
 * Lukee asetukset ympäristömuuttujista ja tarkistaa ne käynnistyksessä (asetukset.md).
 * Koodissa ei ole oletusarvoja: puuttuva arvo kaataa käynnistyksen.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const problems: string[] = [];
  const read = new Reader(env, problems);

  const nodeEnv = read.oneOf("NODE_ENV", ["development", "test", "production"] as const);
  const publicSiteUrl = read.string("PUBLIC_SITE_URL");
  if (nodeEnv === "production" && publicSiteUrl !== "" && !publicSiteUrl.startsWith("https://")) {
    problems.push("PUBLIC_SITE_URL: tuotannossa osoitteen on alettava https://");
  }

  const config: AppConfig = {
    settings: {
      passwordMinLength: read.positiveInt("PASSWORD_MIN_LENGTH"),
      passwordMaxLength: read.positiveInt("PASSWORD_MAX_LENGTH"),
      loginMaxFailedAttempts: read.positiveInt("LOGIN_MAX_FAILED_ATTEMPTS"),
      loginLockoutMinutes: read.positiveInt("LOGIN_LOCKOUT_MINUTES"),
      accessTokenMinutes: read.positiveInt("ACCESS_TOKEN_MINUTES"),
      refreshTokenDays: read.positiveInt("REFRESH_TOKEN_DAYS"),
      userNameMaxLength: read.positiveInt("USER_NAME_MAX_LENGTH"),
      emailMaxLength: read.positiveInt("EMAIL_MAX_LENGTH"),
      vehicleNameMaxLength: read.positiveInt("VEHICLE_NAME_MAX_LENGTH"),
      registrationNumberMaxLength: read.positiveInt("REGISTRATION_NUMBER_MAX_LENGTH"),
      taxiNumberMaxLength: read.positiveInt("TAXI_NUMBER_MAX_LENGTH"),
      maxSeats: read.positiveInt("MAX_SEATS"),
    },
    server: {
      nodeEnv,
      port: read.positiveInt("PORT"),
      databaseUrl: read.string("DATABASE_URL"),
      jwtSecret: read.secret("JWT_SECRET", 32),
      publicSiteUrl,
      trustProxy: read.boolean("TRUST_PROXY"),
      timeZone: read.timeZone("TIME_ZONE"),
      bcryptCost: read.positiveInt("BCRYPT_COST"),
    },
  };

  if (config.settings.passwordMinLength > config.settings.passwordMaxLength) {
    problems.push("PASSWORD_MIN_LENGTH: ei voi olla suurempi kuin PASSWORD_MAX_LENGTH");
  }
  if (problems.length > 0) throw new ConfigError(problems);
  return config;
}

class Reader {
  constructor(
    private readonly env: NodeJS.ProcessEnv,
    private readonly problems: string[],
  ) {}

  string(key: string): string {
    const value = this.env[key]?.trim() ?? "";
    if (value === "") this.problems.push(`${key}: puuttuu`);
    return value;
  }

  secret(key: string, minLength: number): string {
    const value = this.string(key);
    if (value !== "" && value.length < minLength) {
      this.problems.push(`${key}: vähintään ${minLength} merkkiä`);
    }
    return value;
  }

  positiveInt(key: string): number {
    const raw = this.string(key);
    if (raw === "") return 0;
    const value = Number(raw);
    if (!Number.isInteger(value) || value <= 0)
      this.problems.push(`${key}: positiivinen kokonaisluku`);
    return value;
  }

  boolean(key: string): boolean {
    const raw = this.string(key);
    if (raw !== "" && raw !== "true" && raw !== "false")
      this.problems.push(`${key}: true tai false`);
    return raw === "true";
  }

  oneOf<T extends string>(key: string, allowed: readonly T[]): T {
    const raw = this.string(key);
    const match = allowed.find((value) => value === raw);
    if (match === undefined) {
      if (raw !== "") this.problems.push(`${key}: yksi arvoista ${allowed.join(", ")}`);
      return allowed[0] as T;
    }
    return match;
  }

  timeZone(key: string): string {
    const raw = this.string(key);
    if (raw === "") return raw;
    try {
      new Intl.DateTimeFormat("fi-FI", { timeZone: raw });
    } catch {
      this.problems.push(`${key}: tuntematon aikavyöhyke`);
    }
    return raw;
  }
}
