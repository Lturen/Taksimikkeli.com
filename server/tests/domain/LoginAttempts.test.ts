import { describe, expect, it } from "vitest";
import { LoginAttempts } from "../../src/domain/auth/LoginAttempts.js";
import { Email } from "../../src/domain/shared/Email.js";

/**
 * LoginAttempts: yhden sähköpostin epäonnistuneet kirjautumisyritykset ja esto (J2).
 * Entiteetti laskee tilan annetusta hetkestä (`now`), eikä se lue kelloa itse (spec 001 O9).
 * Raja-arvot tulevat parametrina, ei koodista (arkkitehtuuri.md, kielto 7).
 * Se, milloin yritys kirjataan, on use casen asia (J2:n Paikka on Service); tässä vain laskenta.
 */

const policy = { maxFailedAttempts: 5, lockoutMinutes: 15 };

/** Helsingin aika talvella on UTC+2. Testit käyttävät kiinteää päivää. */
const at = (time: string): Date => new Date(`2027-01-05T${time}:00+02:00`);

function email(raw = "matti@taksimikkeli.com"): Email {
  const result = Email.create(raw, { maxLength: 100 });
  if (!result.ok) throw new Error(`Testin sähköposti on virheellinen: ${raw}`);
  return result.value;
}

/** Kirjaa `count` epäonnistunutta yritystä samalla hetkellä. */
function failTimes(attempts: LoginAttempts, count: number, now: Date): void {
  for (let i = 0; i < count; i++) attempts.registerFailure(now, policy);
}

describe("LoginAttempts", () => {
  it("alkaa ilman yrityksiä ja ilman estoa", () => {
    const attempts = LoginAttempts.start(email());

    expect(attempts.failedCount(at("10:00"))).toBe(0);
    expect(attempts.isLocked(at("10:00"))).toBe(false);
    expect(attempts.lockedUntil).toBeNull();
  });

  it("ei estä neljän epäonnistuneen yrityksen jälkeen", () => {
    const attempts = LoginAttempts.start(email());

    failTimes(attempts, 4, at("10:00")); // spec 001 A7

    expect(attempts.failedCount(at("10:00"))).toBe(4);
    expect(attempts.isLocked(at("10:00"))).toBe(false);
  });

  it("estää viidennen epäonnistuneen yrityksen jälkeen 15 minuutiksi", () => {
    const attempts = LoginAttempts.start(email());

    failTimes(attempts, 5, at("10:00")); // spec 001 H8, O3

    expect(attempts.isLocked(at("10:00"))).toBe(true);
    expect(attempts.lockedUntil).toEqual(at("10:15"));
  });

  it("on yhä estetty kello 10:14 ja kertoo, montako sekuntia on jäljellä", () => {
    const attempts = LoginAttempts.start(email());
    failTimes(attempts, 5, at("10:00"));

    expect(attempts.isLocked(at("10:14"))).toBe(true); // spec 001 H8
    expect(attempts.retryAfterSeconds(at("10:14"))).toBe(60);
  });

  it("pyöristää jäljellä olevat sekunnit ylöspäin", () => {
    const attempts = LoginAttempts.start(email());
    failTimes(attempts, 5, at("10:00"));

    const almostEnd = new Date(at("10:15").getTime() - 500); // puoli sekuntia jäljellä

    expect(attempts.retryAfterSeconds(almostEnd)).toBe(1);
  });

  it("vapautuu kello 10:15, ja laskuri on silloin nolla", () => {
    const attempts = LoginAttempts.start(email());
    failTimes(attempts, 5, at("10:00"));

    expect(attempts.isLocked(at("10:15"))).toBe(false); // spec 001 A8
    expect(attempts.failedCount(at("10:15"))).toBe(0); // spec 001 O4
    expect(attempts.retryAfterSeconds(at("10:15"))).toBe(0);
  });

  it("ei pidennä estoa, jos yritys kirjataan eston aikana", () => {
    const attempts = LoginAttempts.start(email());
    failTimes(attempts, 5, at("10:00"));

    attempts.registerFailure(at("10:10"), policy); // spec 001 O3

    expect(attempts.lockedUntil).toEqual(at("10:15"));
    expect(attempts.isLocked(at("10:15"))).toBe(false);
  });

  it("aloittaa laskennan alusta, kun esto on päättynyt", () => {
    const attempts = LoginAttempts.start(email());
    failTimes(attempts, 5, at("10:00"));

    attempts.registerFailure(at("10:20"), policy); // spec 001 O4

    expect(attempts.failedCount(at("10:20"))).toBe(1);
    expect(attempts.isLocked(at("10:20"))).toBe(false);
  });

  it("nollaa laskurin onnistuneen kirjautumisen jälkeen", () => {
    const attempts = LoginAttempts.start(email());
    failTimes(attempts, 4, at("10:00"));

    attempts.reset(); // spec 001 A7, O4

    expect(attempts.failedCount(at("10:01"))).toBe(0);
    failTimes(attempts, 4, at("10:02"));
    expect(attempts.isLocked(at("10:02"))).toBe(false);
  });

  it("laskee yritykset peräkkäisinä ilman aikaikkunaa", () => {
    const attempts = LoginAttempts.start(email());

    failTimes(attempts, 4, at("08:00"));
    attempts.registerFailure(at("16:00"), policy); // spec 001 O3: "viisi peräkkäistä"

    expect(attempts.isLocked(at("16:00"))).toBe(true);
    expect(attempts.lockedUntil).toEqual(at("16:15"));
  });

  it("käyttää annettuja raja-arvoja eikä koodiin kirjoitettuja", () => {
    const attempts = LoginAttempts.start(email());
    const strict = { maxFailedAttempts: 3, lockoutMinutes: 30 };

    for (let i = 0; i < 3; i++) attempts.registerFailure(at("10:00"), strict); // kielto 7

    expect(attempts.isLocked(at("10:00"))).toBe(true);
    expect(attempts.lockedUntil).toEqual(at("10:30"));
  });

  it("palauttaa tallennetun tilan sellaisenaan", () => {
    const attempts = LoginAttempts.restore({
      email: email(),
      failedCount: 5,
      lockedUntil: at("10:15"),
    });

    expect(attempts.email.value).toBe("matti@taksimikkeli.com");
    expect(attempts.isLocked(at("10:14"))).toBe(true);
  });
});
