import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { enGB, fi as fiLocale } from "date-fns/locale";
import type {
  NewRideOrderEmail,
  OutgoingEmail,
  RideOrderDecisionEmail,
} from "../../../domain/ports/EmailSender.js";

/** Yrityksen puhelinnumero viesteissä (ui.md, Yhteystiedot). */
const PHONE = "040 511 8663";
const PHONE_LINK = "tel:+358405118663";

/** Valmis viesti lähetettäväksi. */
export interface RenderedEmail {
  subject: string;
  text: string;
  html: string;
}

/** Osoite linkkeihin ja aikavyöhyke ajoille. */
export interface RenderOptions {
  publicSiteUrl: string;
  timeZone: string;
}

/** Viestin osat, joista tehdään sekä teksti että HTML. */
interface Content {
  subject: string;
  intro: string;
  rows: [label: string, value: string][];
  message: { label: string; text: string } | null;
  button: { label: string; url: string } | null;
  closing: string;
}

const DECISION_TEXTS = {
  fi: {
    accepted: "Kyytisi on vahvistettu",
    acceptedIntro: "Hei! Kyytisi on vahvistettu.",
    acceptedClosing: `Jos suunnitelmasi muuttuvat, soita: ${PHONE}`,
    rejected: "Emme valitettavasti voi ajaa kyytiäsi",
    rejectedIntro: "Hei! Emme valitettavasti voi ajaa pyytämääsi kyytiä.",
    rejectedClosing: `Soita meille, niin etsitään toinen ratkaisu: ${PHONE}`,
    pickupTime: "Noutoaika",
    pickupAddress: "Nouto-osoite",
    destination: "Määränpää",
    message: "Viesti kuljettajalta",
  },
  en: {
    accepted: "Your ride is confirmed",
    acceptedIntro: "Hello! Your ride is confirmed.",
    acceptedClosing: `If your plans change, please call us: ${PHONE}`,
    rejected: "We can't take your ride",
    rejectedIntro: "Hello! Unfortunately we can't take the ride you requested.",
    rejectedClosing: `Please call us and we will look for another solution: ${PHONE}`,
    pickupTime: "Pick-up time",
    pickupAddress: "Pick-up address",
    destination: "Destination",
    message: "Message from the driver",
  },
} as const;

/** Muodostaa viestin otsikon, tekstin ja HTML:n (ui.md, Sähköpostit). */
export function renderEmail(email: OutgoingEmail, options: RenderOptions): RenderedEmail {
  const content =
    email.kind === "NewRideOrder" ? newOrder(email, options) : decision(email, options);
  return { subject: content.subject, text: toText(content), html: toHtml(content) };
}

/** Ilmoitus SuperAdminille ilman tilaajan tietoja (R7, A40). */
function newOrder(email: NewRideOrderEmail, options: RenderOptions): Content {
  const pickup = new TZDate(email.pickupTime, options.timeZone);
  const people = `${email.passengers} ${email.passengers === 1 ? "henkilö" : "henkilöä"}`;
  const short = format(pickup, "EEEEEE d.M. 'klo' H.mm", { locale: fiLocale });
  return {
    subject: `Uusi kyytitilaus: ${short}, ${people}`,
    intro: "Sivustolta tuli uusi kyytitilaus.",
    rows: [
      ["Noutoaika", format(pickup, "EEEEEE d.M.yyyy 'klo' H.mm", { locale: fiLocale })],
      ["Henkilömäärä", people],
      ["Laite", email.device === "" ? "ei tiedossa" : email.device],
      ["IP-osoite", email.ipAddress],
    ],
    message: null,
    button: {
      label: "Avaa tilaus",
      url: `${options.publicSiteUrl}/hallinta/kyytitilaukset/${email.rideOrderId}`,
    },
    closing: "Tilaajan tiedot näkyvät kirjautumisen jälkeen.",
  };
}

/** Päätös tilaajalle lomakkeen kielellä (R12, R14). */
function decision(email: RideOrderDecisionEmail, options: RenderOptions): Content {
  const t = DECISION_TEXTS[email.language];
  const pickup = new TZDate(email.pickupTime, options.timeZone);
  const time =
    email.language === "fi"
      ? format(pickup, "EEEEEE d.M.yyyy 'klo' H.mm", { locale: fiLocale })
      : format(pickup, "EEE d MMM yyyy, HH:mm", { locale: enGB });
  const accepted = email.kind === "RideOrderAccepted";
  return {
    subject: accepted ? t.accepted : t.rejected,
    intro: accepted ? t.acceptedIntro : t.rejectedIntro,
    rows: accepted
      ? [
          [t.pickupTime, time],
          [t.pickupAddress, email.pickupAddress],
          [t.destination, email.destination],
        ]
      : [[t.pickupTime, time]],
    message: email.message === null ? null : { label: t.message, text: email.message },
    button: null,
    closing: accepted ? t.acceptedClosing : t.rejectedClosing,
  };
}

function toText({ intro, rows, message, button, closing }: Content): string {
  return [
    intro,
    rows.map(([label, value]) => `${label}: ${value}`).join("\n"),
    ...(message === null ? [] : [`${message.label}:\n${message.text}`]),
    ...(button === null ? [] : [`${button.label}: ${button.url}`]),
    closing,
    "Taksi Mikkeli",
  ].join("\n\n");
}

/** Yksinkertainen HTML ilman kuvia. Kaikki käyttäjän teksti escapetaan (R1, R14). */
function toHtml({ intro, rows, message, button, closing }: Content): string {
  const parts = [
    `<p>${escapeHtml(intro)}</p>`,
    `<p>${rows.map(([label, value]) => `<strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}`).join("<br>")}</p>`,
    message === null
      ? ""
      : `<p><strong>${escapeHtml(message.label)}:</strong><br>${escapeHtml(message.text).replace(/\r?\n/g, "<br>")}</p>`,
    button === null
      ? ""
      : `<p><a href="${escapeHtml(button.url)}" style="display:inline-block;padding:12px 20px;background:#111827;color:#ffffff;text-decoration:none;border-radius:6px">${escapeHtml(button.label)}</a></p>`,
    `<p>${escapeHtml(closing).replace(PHONE, `<a href="${PHONE_LINK}">${PHONE}</a>`)}</p>`,
    "<p>Taksi Mikkeli</p>",
  ];
  return `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#111827">${parts.join("")}</div>`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
