/** Ilmoitus SuperAdminille uudesta kyytitilauksesta. Ei tilaajan nimeä, yhteystietoja eikä osoitteita (R7, A40). */
export interface NewRideOrderEmail {
  kind: "NewRideOrder";
  to: string;
  rideOrderId: string;
  pickupTime: Date;
  passengers: number;
  device: string;
  ipAddress: string;
}

/** Päätös tilaajalle lomakkeen kielellä (R12). `message` on SuperAdminin viesti sellaisenaan (R14). */
export interface RideOrderDecisionEmail {
  kind: "RideOrderAccepted" | "RideOrderRejected";
  to: string;
  language: "fi" | "en";
  pickupTime: Date;
  pickupAddress: string;
  destination: string;
  message: string | null;
}

/** Lähetettävä viesti tietoina. Otsikon ja tekstin muodostaa Infrastructure (email/templates). */
export type OutgoingEmail = NewRideOrderEmail | RideOrderDecisionEmail;

/** Portti: sähköpostin lähetys. Yksi viesti yhdelle vastaanottajalle. */
export interface EmailSender {
  /** Heittää poikkeuksen, jos lähetys epäonnistuu. Use case kirjaa sen eikä peru tallennusta (kielto 11). */
  send(email: OutgoingEmail): Promise<void>;
}
