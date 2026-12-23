import type { EmailSender, OutgoingEmail } from "../../../src/domain/ports/EmailSender.js";

/**
 * Sähköpostin lähetys muistiin (R7, R12). Viesti on portissa tietoina (`kind` ja kentät), ja tekstin
 * muodostaa Infrastructure (infrastructure/email/templates). `failing = true` jäljittelee palvelinta,
 * joka ei vastaa: `send` heittää poikkeuksen (009 A9, A10).
 */
export class RecordingEmailSender implements EmailSender {
  readonly sent: OutgoingEmail[] = [];
  failing = false;

  async send(email: OutgoingEmail): Promise<void> {
    if (this.failing) throw new Error("Sähköpostipalvelin ei vastaa");
    this.sent.push(email);
  }

  clear(): void {
    this.sent.length = 0;
    this.failing = false;
  }
}
