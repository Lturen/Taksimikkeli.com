import { describe, expect, it } from "vitest";
import { renderEmail } from "../../src/infrastructure/email/templates/renderEmail.js";
import type {
  NewRideOrderEmail,
  RideOrderDecisionEmail,
} from "../../src/domain/ports/EmailSender.js";

/** Sähköpostien tekstit (ui.md, Sähköpostit; R7, R12, R14). Ei SMTP-yhteyttä. */

const OPTIONS = { publicSiteUrl: "https://taksimikkeli.com", timeZone: "Europe/Helsinki" };
const PICKUP = new Date("2027-01-05T14:30:00+02:00");

const newOrder: NewRideOrderEmail = {
  kind: "NewRideOrder",
  to: "mikko@taksimikkeli.com",
  rideOrderId: "80000000-0000-4000-8000-000000000001",
  pickupTime: PICKUP,
  passengers: 2,
  device: "<b>Mozilla</b>",
  ipAddress: "203.0.113.7",
};
const decision = (overrides: Partial<RideOrderDecisionEmail> = {}): RideOrderDecisionEmail => ({
  kind: "RideOrderAccepted",
  to: "anna@example.com",
  language: "fi",
  pickupTime: PICKUP,
  pickupAddress: "Hallituskatu 1",
  destination: "Lentokenttä",
  message: null,
  ...overrides,
});
const render = (email: NewRideOrderEmail | RideOrderDecisionEmail) => renderEmail(email, OPTIONS);

describe("uusi kyytitilaus", () => {
  it("otsikko, tiedot ja linkki tilaukseen", () => {
    const { subject, text, html } = render(newOrder); // spec 009 A2, R7

    expect(subject).toBe("Uusi kyytitilaus: ti 5.1. klo 14.30, 2 henkilöä");
    const link = `https://taksimikkeli.com/hallinta/kyytitilaukset/${newOrder.rideOrderId}`;
    for (const body of [text, html]) {
      expect(body).toContain(link);
      expect(body).toContain("Avaa tilaus");
      expect(body).toContain("203.0.113.7");
    }
  });

  it("yksi henkilö taipuu oikein", () => {
    expect(render({ ...newOrder, passengers: 1 }).subject).toMatch(/, 1 henkilö$/);
  });

  it("käyttäjän antama teksti näkyy HTML-viestissä tekstinä", () => {
    const { text, html } = render(newOrder); // spec 009 A14

    expect(text).toContain("<b>Mozilla</b>");
    expect(html).toContain("&lt;b&gt;Mozilla&lt;/b&gt;");
    expect(html).not.toContain("<b>Mozilla</b>");
  });
});

describe("päätös tilaajalle", () => {
  it.each([
    ["RideOrderAccepted", "fi", "Kyytisi on vahvistettu"], // spec 009 A6
    ["RideOrderAccepted", "en", "Your ride is confirmed"],
    ["RideOrderRejected", "fi", "Emme valitettavasti voi ajaa kyytiäsi"], // spec 009 A7
    ["RideOrderRejected", "en", "We can't take your ride"],
  ] as const)("%s (%s): %s", (kind, language, subject) => {
    const email = render(decision({ kind, language }));

    expect(email.subject).toBe(subject);
    expect(email.text).toContain("040 511 8663"); // R12
  });

  it("vahvistuksessa ovat osoitteet ja aika kielen muodossa", () => {
    const fi = render(decision()).text;
    const en = render(decision({ language: "en" })).text;

    for (const body of [fi, en]) {
      expect(body).toContain("Hallituskatu 1");
      expect(body).toContain("Lentokenttä");
    }
    expect(fi).toContain("ti 5.1.2027 klo 14.30");
    expect(en).toContain("Tue 5 Jan 2027, 14:30");
  });

  it("SuperAdminin viesti on mukana sellaisenaan, HTML:ssä tekstinä", () => {
    const message = "Hinta noin 35 €\n<i>Tervetuloa</i>";
    const { text, html } = render(decision({ language: "en", message })); // R14

    expect(text).toContain(message);
    expect(html).toContain("&lt;i&gt;Tervetuloa&lt;/i&gt;");
  });

  it("ilman viestiä ei jää tyhjää kohtaa", () => {
    expect(render(decision()).text).not.toMatch(/null|undefined/);
  });
});
