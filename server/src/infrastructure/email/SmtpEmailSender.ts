import { createTransport, type Transporter } from "nodemailer";
import type { EmailSender, OutgoingEmail } from "../../domain/ports/EmailSender.js";
import { renderEmail, type RenderOptions } from "./templates/renderEmail.js";

/** SMTP-palvelimen tiedot ja osoitteet (asetukset.md, Sähköposti). */
export interface SmtpOptions {
  host: string;
  port: number;
  user: string;
  password: string;
  from: string;
  replyTo: string;
}

/** Portissa 465 yhteys on salattu alusta asti, muissa vaaditaan STARTTLS. */
const IMPLICIT_TLS_PORT = 465;
const TIMEOUT_MS = 10_000;

/** Sähköpostin lähetys SMTP:llä (R7, R12). */
export class SmtpEmailSender implements EmailSender {
  private readonly transport: Transporter;

  constructor(
    private readonly smtp: SmtpOptions,
    private readonly render: RenderOptions,
  ) {
    const { host, port, user, password } = smtp;
    this.transport = createTransport({
      host,
      port,
      secure: port === IMPLICIT_TLS_PORT,
      requireTLS: port !== IMPLICIT_TLS_PORT,
      auth: { user, pass: password },
      connectionTimeout: TIMEOUT_MS,
      greetingTimeout: TIMEOUT_MS,
      socketTimeout: TIMEOUT_MS,
    });
  }

  async send(email: OutgoingEmail): Promise<void> {
    await this.transport.sendMail({
      from: this.smtp.from,
      to: email.to,
      // Vastausosoite vain tilaajalle lähteviin viesteihin (A96).
      ...(email.kind === "NewRideOrder" ? {} : { replyTo: this.smtp.replyTo }),
      ...renderEmail(email, this.render),
    });
  }
}
