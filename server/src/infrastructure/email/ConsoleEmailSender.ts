import type { EmailSender, OutgoingEmail } from "../../domain/ports/EmailSender.js";
import { renderEmail, type RenderOptions } from "./templates/renderEmail.js";

/** Kehityksen "lähetys": viesti tulostuu konsoliin (EMAIL_MODE=console). Ei tuotannossa. */
export class ConsoleEmailSender implements EmailSender {
  constructor(private readonly render: RenderOptions) {}

  async send(email: OutgoingEmail): Promise<void> {
    const { subject, text } = renderEmail(email, this.render);
    console.log(`--- Sähköposti: ${email.to} ---\n${subject}\n\n${text}\n---`);
  }
}
