/** Portti: nyt-hetki. Domain ja Application eivät lue konetta suoraan (kielto 5). */
export interface Clock {
  now(): Date;
}
