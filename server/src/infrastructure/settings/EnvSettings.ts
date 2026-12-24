import type { SmtpOptions } from "../email/SmtpEmailSender.js";
import type { Settings } from "../../domain/ports/Settings.js";

/** Sähköpostin lähetys. SMTP-tiedot vaaditaan vain, kun viestit lähetetään oikeasti. */
export type EmailConfig = { mode: "console" } | ({ mode: "smtp" } & SmtpOptions);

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
  uploadsDir: string;
  imageMaxWidthPx: number;
  imageWebpQuality: number;
  email: EmailConfig;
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
      shiftMaxHours: read.positiveInt("SHIFT_MAX_HOURS"),
      shiftInfoMaxLength: read.positiveInt("SHIFT_INFO_MAX_LENGTH"),
      calendarMaxRangeDays: read.positiveInt("CALENDAR_MAX_RANGE_DAYS"),
      noteMaxLength: read.positiveInt("NOTE_MAX_LENGTH"),
      notesPageSize: read.positiveInt("NOTES_PAGE_SIZE"),
      blogTitleMaxLength: read.positiveInt("BLOG_TITLE_MAX_LENGTH"),
      blogContentMaxLength: read.positiveInt("BLOG_CONTENT_MAX_LENGTH"),
      blogPageSize: read.positiveInt("BLOG_PAGE_SIZE"),
      serviceTitleMaxLength: read.positiveInt("SERVICE_TITLE_MAX_LENGTH"),
      serviceDescriptionMaxLength: read.positiveInt("SERVICE_DESCRIPTION_MAX_LENGTH"),
      announcementTitleMaxLength: read.positiveInt("ANNOUNCEMENT_TITLE_MAX_LENGTH"),
      announcementContentMaxLength: read.positiveInt("ANNOUNCEMENT_CONTENT_MAX_LENGTH"),
      announcementsOnHomePage: read.positiveInt("ANNOUNCEMENTS_ON_HOME_PAGE"),
      imageMaxBytes: read.positiveInt("IMAGE_MAX_BYTES"),
      imageAltMaxLength: read.positiveInt("IMAGE_ALT_MAX_LENGTH"),
      pickupMinHoursAhead: read.positiveInt("PICKUP_MIN_HOURS_AHEAD"),
      pickupMaxMonthsAhead: read.positiveInt("PICKUP_MAX_MONTHS_AHEAD"),
      rideOrderNameMaxLength: read.positiveInt("RIDE_ORDER_NAME_MAX_LENGTH"),
      rideOrderPhoneMinLength: read.positiveInt("RIDE_ORDER_PHONE_MIN_LENGTH"),
      rideOrderPhoneMaxLength: read.positiveInt("RIDE_ORDER_PHONE_MAX_LENGTH"),
      rideOrderAddressMaxLength: read.positiveInt("RIDE_ORDER_ADDRESS_MAX_LENGTH"),
      rideOrderDetailsMaxLength: read.positiveInt("RIDE_ORDER_DETAILS_MAX_LENGTH"),
      rideOrderMessageMaxLength: read.positiveInt("RIDE_ORDER_MESSAGE_MAX_LENGTH"),
      rideOrdersPerIpPerHour: read.positiveInt("RIDE_ORDERS_PER_IP_PER_HOUR"),
      rideOrderRetentionMonths: read.positiveInt("RIDE_ORDER_RETENTION_MONTHS"),
      companyName: read.string("COMPANY_NAME"),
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
      uploadsDir: read.string("UPLOADS_DIR"),
      imageMaxWidthPx: read.positiveInt("IMAGE_MAX_WIDTH_PX"),
      imageWebpQuality: read.positiveInt("IMAGE_WEBP_QUALITY"),
      email: readEmail(read),
    },
  };

  if (config.settings.passwordMinLength > config.settings.passwordMaxLength) {
    problems.push("PASSWORD_MIN_LENGTH: ei voi olla suurempi kuin PASSWORD_MAX_LENGTH");
  }
  if (nodeEnv === "production" && config.server.email.mode === "console") {
    problems.push("EMAIL_MODE: tuotannossa arvon on oltava smtp");
  }
  if (config.server.imageWebpQuality > 100) problems.push("IMAGE_WEBP_QUALITY: enintään 100");
  if (problems.length > 0) throw new ConfigError(problems);
  return config;
}

function readEmail(read: Reader): EmailConfig {
  const mode = read.oneOf("EMAIL_MODE", ["console", "smtp"] as const);
  if (mode === "console") return { mode };
  return {
    mode,
    host: read.string("SMTP_HOST"),
    port: read.positiveInt("SMTP_PORT"),
    user: read.string("SMTP_USER"),
    password: read.string("SMTP_PASSWORD"),
    from: read.string("EMAIL_FROM"),
    replyTo: read.string("EMAIL_REPLY_TO"),
  };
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
