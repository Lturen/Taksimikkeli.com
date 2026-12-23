import sharp from "sharp";

/** Kuvat API-testeihin (B2, B8). Kuvat tehdään ajossa, joten repossa ei ole testikuvia. */

export const MB = 1024 * 1024;

/** Yksivärinen JPEG annetussa koossa. */
export function jpeg(width = 40, height = 20): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: "#0196ce" } })
    .jpeg()
    .toBuffer();
}

export function png(width = 40, height = 20): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: "#0196ce" } })
    .png()
    .toBuffer();
}

export function gif(): Promise<Buffer> {
  return sharp({ create: { width: 10, height: 10, channels: 3, background: "#0196ce" } })
    .gif()
    .toBuffer();
}

/** Kelvollinen JPEG, joka on täsmälleen annetun kokoinen (täyte kuvan lopun jälkeen). */
export async function jpegOfSize(bytes: number): Promise<Buffer> {
  const image = await jpeg();
  return Buffer.concat([image, Buffer.alloc(bytes - image.length)]);
}

/**
 * Puhelimen pystykuva: pikselit ovat vaakana (40 × 20, vasen puoli punainen) ja EXIF kertoo
 * kääntää kuvan 90° myötäpäivään. Mukana on sijaintitieto (B8, 006 A16).
 */
export async function phonePortrait(): Promise<Buffer> {
  const red = await sharp({ create: { width: 20, height: 20, channels: 3, background: "#ff0000" } })
    .png()
    .toBuffer();
  return sharp({ create: { width: 40, height: 20, channels: 3, background: "#0000ff" } })
    .composite([{ input: red, left: 0, top: 0 }])
    .withMetadata({ orientation: 6 })
    .withExifMerge({ IFD3: { GPSLatitudeRef: "N", GPSLatitude: "61/1 41/1 0/1" } })
    .jpeg({ quality: 100, chromaSubsampling: "4:4:4" })
    .toBuffer();
}

/** JPEG-otsikolla alkava tiedosto, jota ei voi käsitellä (006 H15). */
export async function brokenJpeg(): Promise<Buffer> {
  return (await jpeg(400, 400)).subarray(0, 200);
}
