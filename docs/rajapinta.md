# Rajapinta — Taksimikkeli

API on ainoa tapa, jolla frontend puhuu järjestelmälle, myös silloin, kun frontend piirtää julkisen sivun palvelimella ([arkkitehtuuri.md](arkkitehtuuri.md), Hakukonenäkyvyys). Tämä dokumentti on ulospäin näkyvä sopimus: reitit, kentät, tyypit, virheet ja statuskoodit. Se ei kuvaa koodia. Malli: [../../Pelihuone/docs/rajapinta.md](../../Pelihuone/docs/rajapinta.md).

**API on englanniksi:** reitit, kenttien nimet, arvot ja virhekoodit. Vain virheiden `message` on käyttäjän kielellä.

**Tila: valmis.** Asiakas on vastannut kysymyksiin A92–A94 (tiedoston lopussa).

## Yleiset säännöt

- **Perusosoite:** `/api`. Versiointia ei ole.
- **Muoto:** JSON, UTF-8, kentät `camelCase`. Kuvan sisältävät lomakkeet lähetetään `multipart/form-data`-muodossa (ks. [Kuvalliset lomakkeet](#kuvalliset-lomakkeet)).
- **Ajat:** hetket ovat ISO 8601 -muodossa aikavyöhykkeen siirtymällä, esim. `2027-01-05T08:00:00+02:00`. Pyynnössä kelpaa mikä tahansa siirtymä, ja palvelin muuntaa. Vastauksessa hetket ovat Suomen ajassa (Europe/Helsinki). Ajat ovat minuutin tarkkuudella: sekunnit hylätään (`FIELD_INVALID`). Päivät ovat muotoa `YYYY-MM-DD`.
- **Tunnistautuminen:** access-token kulkee otsikossa `Authorization: Bearer <accessToken>`. Refresh-token kulkee vain evästeessä `refreshToken` (httpOnly, Secure, SameSite=Strict, Path=`/api/auth`), eikä sitä koskaan palauteta vastauksen rungossa (A84). Toimija on aina tokenin omistaja, ei koskaan pyynnön sisällöstä (B5, I5, M6, R5).
- **Rooli** luetaan tietokannasta jokaisella suojatulla pyynnöllä, ei tokenista (J4). Siksi `GET /api/me` on oikea paikka tietää rooli.
- **Kieli:** virheiden `message` tulee otsikon `Accept-Language` mukaan (`fi` tai `en`, oletus `fi`). Julkisen sivuston sisältö haetaan parametrilla `lang=fi|en` (010 O4, O6). Muu arvo hylätään (`INVALID_REQUEST`).
- **Pelkkä teksti:** kaikki käyttäjän kirjoittama teksti tallennetaan ja palautetaan sellaisenaan. API ei tulkitse eikä poista HTML:ää (B1, M1, P1, I1, R1).
- **Välilyönnit:** tekstikenttien alusta ja lopusta poistetaan välilyönnit ennen tarkistusta (001 O7, 004 O5, 006 O3, 007 O8, 009 O1, 011 O2). Salasanaa ei muuteta.
- **Lipuilla palvelin kertoo, mitä käyttäjä voi tehdä** (`canEdit`, `canDelete`, `canAccept`). Liput lasketaan palvelimen kellosta ja tietokannan roolista, jotta frontend ei laske sääntöjä itse.
- **Ohi frontin annetut ylimääräiset kentät** (kirjoittaja, luontiaika, rooli, IP-osoite, tila) ohitetaan hiljaa, eivätkä ne aiheuta virhettä (003 H9, 006 H10, 008 H6, 009 H11, 011 H7).
- **Sääntöjä ei tarkisteta reitissä.** Reitti muuttaa use casen tuloksen statuskoodiksi ([arkkitehtuuri.md](arkkitehtuuri.md), kielto 1).

### Virhevastaus

Kaikki virheet ovat tätä muotoa:

```json
{
  "code": "VEHICLE_ON_SHIFT",
  "message": "Auto on jo vuorossa valittuna aikana.",
  "details": { "field": "vehicleId" }
}
```

| Kenttä | Tyyppi | Kuvaus |
|---|---|---|
| `code` | string | Vakaa tunniste ([Virhekoodit](#virhekoodit)). Frontend kääntää sen avaimeksi `errors.<CODE>`. |
| `message` | string | Selkokielinen syy käyttäjän kielellä. Voi muuttua. |
| `details` | object, valinnainen | Koodikohtaista lisätietoa: `field` (kenttä), `reason` (`required`, `tooShort`, `tooLong`, `format`, `range`), `min` ja `max` (raja-arvot), `retryAfterSeconds` (milloin voi yrittää uudelleen). |

### Listat ja sivutus

Sivutettuja ovat blogi (006 O2) ja muistiinpanot (011 O9). Sivukoko tulee asetuksista, eikä frontend valitse sitä.

- Kyselyparametri: `page` (alkaen 1, oletus 1).
- Vastaus: `{ "items": [ ... ], "page": 1, "pageSize": 10, "total": 12 }`.

Muut listat ovat lyhyitä ja palautetaan taulukkona ilman sivutusta.

### Kuvalliset lomakkeet

Blogipostaus ja palvelu luodaan ja muokataan yhdellä `multipart/form-data`-pyynnöllä (A92), jossa on kaksi osaa:

| Osa | Sisältö |
|---|---|
| `data` | JSON-merkkijono, jonka muoto kerrotaan reitin kohdalla. |
| `image` | Valinnainen kuvatiedosto: postaus, palvelu ja auto voivat olla myös kuvattomia (vastaukset A92 ja A119) (JPEG, PNG tai WebP, enintään 15 MB; B2, A104). Useampi `image`-osa hylätään (`TOO_MANY_IMAGES`). |

Kuva käsitellään ennen tallennusta: piilotiedot pois, oikein päin, WebP-muotoon ja enintään asetuksen mukaiseen leveyteen (B8). Tiedostonimi muodostetaan sivun osoitetunnuksesta tai auton nimestä (B11), eikä lähetetyn tiedoston nimeä käytetä. Jos kuvaa ei voi käsitellä tai tallentaa, mitään ei tallenneta (006 H12, H15; 007 H8; 004 H15).

Muokatessa: uusi `image` vaihtaa kuvan, `"removeImage": true` datassa poistaa sen, ja ilman kumpaakaan kuva säilyy. Vanha tiedosto poistetaan levyltä (B7).

### Kuvien osoitteet

Kuvat tarjoillaan osoitteesta `/kuvat/<kansio>/<nimi>.webp`, esim. `/kuvat/palvelut/kela-kyydit.webp`, `/kuvat/blogi/uusi-mersu-kalustoon.webp` ja `/kuvat/autot/toyota-proace.webp` (B11). Osoite ei vaadi kirjautumista. Koska vaihdettu kuva saa aina uuden nimen, tiedostoa saa säilyttää välimuistissa pitkään (`Cache-Control: public, max-age=31536000, immutable`).

## Reitit

### Kirjautuminen ja oma tili

| Toiminto | Reitti | Kuka | Speksi |
|---|---|---|---|
| Kirjaudu | `POST /api/auth/login` | Kuka tahansa | 001 |
| Uusi tokenit | `POST /api/auth/refresh` | Refresh-evästeen haltija | 002 |
| Kirjaudu ulos | `POST /api/auth/logout` | Kuka tahansa | 002 |
| Oma käyttäjä | `GET /api/me` | Kirjautunut | 002 |
| Vaihda oma salasana | `PUT /api/me/password` | Kirjautunut | 003 |
| Vaihda oma sähköposti | `PUT /api/me/email` | SuperAdmin | 003 |

### Hallinta (kirjautunut)

| Toiminto | Reitti | Kuka | Speksi |
|---|---|---|---|
| Käyttäjälista | `GET /api/users` | SuperAdmin | 003 |
| Lisää työntekijä | `POST /api/users` | SuperAdmin | 003 |
| Muokkaa työntekijää | `PUT /api/users/{id}` | SuperAdmin | 003 |
| Poista työntekijä | `DELETE /api/users/{id}` | SuperAdmin | 003 |
| Aseta työntekijän salasana | `PUT /api/users/{id}/password` | SuperAdmin | 003 |
| Autolista | `GET /api/vehicles` | Kirjautunut | 004, 011 |
| Lisää, muokkaa, poista auto | `POST /api/vehicles`, `PUT /api/vehicles/{id}`, `DELETE /api/vehicles/{id}` | SuperAdmin | 004 |
| Vaihda auton tila | `PUT /api/vehicles/{id}/status` | SuperAdmin | 004 |
| Autot nyt ajossa | `GET /api/vehicles/on-duty` | Kirjautunut | 005 |
| Kalenteri | `GET /api/calendar?from=&to=` | Kirjautunut | 005, 011 |
| Lisää, muokkaa, poista vuoro | `POST /api/shifts`, `PUT /api/shifts/{id}`, `DELETE /api/shifts/{id}` | SuperAdmin | 005 |
| Muistiinpanot | `GET /api/notes?page=&vehicleId=&from=&to=` | Kirjautunut | 011 |
| Kirjoita, muokkaa, poista muistiinpano | `POST /api/notes`, `PUT /api/notes/{id}`, `DELETE /api/notes/{id}` | Kirjautunut (muokkaus kirjoittaja, poisto kirjoittaja tai SuperAdmin) | 011 |
| Blogipostausten hallintalista | `GET /api/blog-posts?page=` | Kirjautunut | 006 |
| Julkaise, muokkaa, poista postaus | `POST /api/blog-posts`, `PUT /api/blog-posts/{id}`, `DELETE /api/blog-posts/{id}` | Kirjautunut (muokkaus kirjoittaja, poisto kirjoittaja tai SuperAdmin) | 006 |
| Palveluiden hallintalista | `GET /api/services` | SuperAdmin | 007 |
| Lisää, muokkaa, poista palvelu | `POST /api/services`, `PUT /api/services/{id}`, `DELETE /api/services/{id}` | SuperAdmin | 007 |
| Muuta palveluiden järjestystä | `PUT /api/services/order` | SuperAdmin | 007 |
| Ilmoitusten hallintalista | `GET /api/announcements` | SuperAdmin | 008 |
| Lisää, muokkaa, poista ilmoitus | `POST /api/announcements`, `PUT /api/announcements/{id}`, `DELETE /api/announcements/{id}` | SuperAdmin | 008 |
| Kyytitilausten hallintalista | `GET /api/ride-orders` | SuperAdmin | 009 |
| Yksi kyytitilaus | `GET /api/ride-orders/{id}` | SuperAdmin | 009 |
| Hyväksy, hylkää kyytitilaus | `POST /api/ride-orders/{id}/accept`, `POST /api/ride-orders/{id}/reject` | SuperAdmin | 009 |

### Julkinen sivusto (kuka tahansa)

| Toiminto | Reitti | Speksi |
|---|---|---|
| Julkiset asetukset | `GET /api/settings` | – |
| Etusivu | `GET /api/site/home?lang=` | 004, 007, 008, 010 |
| Palvelut (navigaatio) | `GET /api/site/services?lang=` | 007, 010 |
| Yksi palvelu | `GET /api/site/services/{slug}?lang=` | 007, 010 |
| Blogi | `GET /api/site/blog?page=` | 006, 010 |
| Yksi blogipostaus | `GET /api/site/blog/{slug}` | 006, 010 |
| Sivukartan tiedot | `GET /api/site/sitemap` | arkkitehtuuri.md |
| Kyytitilauslomakkeen valinnat | `GET /api/ride-orders/options` | 009 |
| Lähetä kyytitilaus | `POST /api/ride-orders` | 009 |
| Kuvatiedosto | `GET /kuvat/{kansio}/{nimi}.webp` | 004, 006, 007 |

## Tyypit

Yleiset arvoluettelot:

| Nimi | Arvot |
|---|---|
| `role` | `SuperAdmin`, `Admin` (käyttöliittymässä "Työntekijä", A33) |
| `vehicleStatus` | `InUse` (Käytössä), `InService` (Huollossa) |
| `language` | `fi`, `en` |
| `rideOrderStatus` | `New` (Uusi), `Accepted` (Hyväksytty), `Rejected` (Hylätty) |
| `announcementStatus` | `Upcoming` (tuleva), `Active` (voimassa), `Expired` (vanhentunut). Lasketaan palvelimen kellosta (008), ei tallenneta. |

Kentät, joiden perässä on `?`, ovat valinnaisia tai voivat olla `null`.

### Yhteiset

- **LocalizedText** (hallinta, pyynnöt ja vastaukset): `{ "fi": string, "en"?: string }`. Suomi on pakollinen (P1, I1).
- **LocalizedValue** (julkinen sivusto): `{ "text": string, "lang": language }`. Teksti on pyydetyllä kielellä, tai suomeksi, jos englanninkielinen puuttuu. `lang` kertoo, kumpi palautettiin, jotta sivu voi merkitä tekstin kielen oikein (010 O6, O9).
- **Image**: `url` (string, esim. `/kuvat/palvelut/kela-kyydit.webp`), `width` (number), `height` (number), `alt?` (string tai LocalizedText tai LocalizedValue, ks. reitti).
- **AuthResult**: `accessToken` (string), `accessTokenExpiresAt` (datetime), `user` (Me). Refresh-token asetetaan samalla evästeeseen.

### Me ja User
- **Me**: `id` (string, UUID), `name`, `email`, `role` (role).
- **User** (käyttäjälista): `id`, `name`, `email`, `role`, `createdAt` (datetime), `canEdit` (boolean: vain Admin), `canDelete` (boolean: vain Admin).

### Vehicle
`id`, `name`, `registrationNumber` (isoilla kirjaimilla), `taxiNumber` (string, vain numeroita), `seats` (number), `status` (vehicleStatus), `image?` (Image, `alt` on LocalizedText), `notes` (taulukko Note, uusin ensin; autoon liitetyt muistiinpanot, 011 O4).

### FleetCard (sivusto)
`name`, `seats`, `taxiNumber`, `image?` (Image, `alt` on LocalizedValue). Ei rekisterinumeroa, tilaa eikä tunnistetta (C7).

### Shift
`id`, `driver` (`{ id, name }`), `vehicle` (`{ id, name, taxiNumber, status, isDeleted }`), `startsAt` (datetime), `endsAt` (datetime), `info?` (string), `createdByName` (string), `notes` (taulukko Note), `vehicleInService` (boolean: tuleva vuoro, jonka auto on Huollossa, C4), `canEdit` (boolean: tuleva vuoro ja SuperAdmin), `canEditEndOnly` (boolean: kesken oleva vuoro ja SuperAdmin), `canDelete` (boolean: tuleva vuoro ja SuperAdmin).

Poistetun kuljettajan tai auton nimi näkyy menneissä vuoroissa (K8, C5).

### Note
`id`, `content` (pelkkää tekstiä), `authorName`, `createdAt` (datetime), `editedAt?` (datetime), `vehicle?` (`{ id, name, isDeleted }`), `shift?` (`{ id, startsAt, endsAt, driverName }`), `date?` (päivä), `canEdit` (boolean: kirjoittaja), `canDelete` (boolean: kirjoittaja tai SuperAdmin).

### BlogPost (hallinta)
`id`, `slug`, `title`, `content`, `language` (language), `showAuthorName` (boolean), `authorName` (aina, B10), `byline` (sivustolla näkyvä nimi), `publishedAt` (datetime), `editedAt?` (datetime), `image?` (Image, `alt?` string), `canEdit` (boolean: kirjoittaja), `canDelete` (boolean: kirjoittaja tai SuperAdmin).

### PublicBlogPost (sivusto)
`slug`, `title`, `content`, `language` (kirjoituskieli, B13), `byline` (yrityksen nimi tai kirjoittajan nimi tämän valinnan mukaan, B10), `publishedAt`, `editedAt?`, `image?` (Image, `alt?` string). Ei kirjoittajan tunnistetta eikä piilotettua nimeä (006 H13).

### Service (hallinta)
`id`, `slug`, `title` (LocalizedText), `description` (LocalizedText), `image?` (Image, `alt?` LocalizedText), `visible` (boolean), `position` (number, 1 = ensimmäinen), `createdAt`, `editedAt?`.

### PublicService (sivusto)
`slug`, `title` (LocalizedValue), `description` (LocalizedValue), `image?` (Image, `alt?` LocalizedValue), `updatedAt` (datetime).

### Announcement (hallinta)
`id`, `title` (LocalizedText), `content` (LocalizedText), `visibleFrom` (datetime), `visibleUntil?` (datetime), `status` (announcementStatus), `authorName`, `createdAt`, `editedAt?`.

### PublicAnnouncement (sivusto)
`title` (LocalizedValue), `content` (LocalizedValue). Ei päivämääriä eikä kirjoittajaa (008 O7, O9).

### RideOrder (SuperAdmin)
`id`, `status` (rideOrderStatus), `name`, `phone`, `email`, `pickupAddress`, `destination`, `pickupTime` (datetime), `passengers` (number), `requestedVehicle?` (`{ id, name, taxiNumber, isDeleted }`), `details?`, `language` (language), `ipAddress`, `device` (selaimen User-Agent), `consentAt` (datetime), `createdAt`, `decidedByName?`, `decidedAt?`, `message?` (SuperAdminin viesti tilaajalle), `responseSentAt?` (datetime), `pickupTimePassed` (boolean, R15), `canAccept` (boolean: Uusi ja noutoaika ei mennyt), `canReject` (boolean: Uusi).

### Settings (julkinen osa asetuksista)
Pituus- ja määrärajat, joita frontend käyttää lomakkeissa ja ohjeteksteissä ([asetukset.md](asetukset.md)): `passwordMinLength`, `passwordMaxLength`, `userNameMaxLength`, `emailMaxLength`, `vehicleNameMaxLength`, `registrationNumberMaxLength`, `taxiNumberMaxLength`, `maxSeats`, `shiftMaxHours`, `shiftInfoMaxLength`, `calendarMaxRangeDays`, `noteMaxLength`, `blogTitleMaxLength`, `blogContentMaxLength`, `imageMaxBytes`, `imageAltMaxLength`, `serviceTitleMaxLength`, `serviceDescriptionMaxLength`, `announcementTitleMaxLength`, `announcementContentMaxLength`, `rideOrderNameMaxLength`, `rideOrderPhoneMinLength`, `rideOrderPhoneMaxLength`, `rideOrderAddressMaxLength`, `rideOrderDetailsMaxLength`, `rideOrderMessageMaxLength`, `pickupMinHoursAhead`, `pickupMaxMonthsAhead` (kaikki number). Ei salaisuuksia eikä palvelimen sisäisiä arvoja.

## Pyynnöt ja vastaukset

### Kirjautuminen ja tokenit (001, 002)

**Kirjaudu — `POST /api/auth/login`**
- **Pyyntö:** `{ "email": string, "password": string }`. `password` on frontin SHA-256-tiiviste, 64 heksamerkkiä pienillä kirjaimilla (K3b). Muu muoto → 400 `INVALID_REQUEST`, eikä arvoa kirjoiteta lokiin (001 H6, H7).
- **Vastaus (200):** AuthResult ja refresh-eväste.
- Väärä sähköposti, väärä salasana ja poistettu käyttäjä antavat saman vastauksen 401 `LOGIN_FAILED` (J1, 001 H1–H3). Esto antaa 429 `TOO_MANY_ATTEMPTS`, myös sähköpostille, jota ei ole (J2, 001 O5). Virheellinen pyyntö (400) ei kasvata laskuria.

**Uusi tokenit — `POST /api/auth/refresh`**
- **Pyyntö:** ei runkoa. Refresh-token tulee evästeestä.
- **Vastaus (200):** AuthResult ja uusi refresh-eväste. Vanha token merkitään korvatuksi (J6).
- Puuttuva, tuntematon, vanhentunut, mitätöity tai poistetun käyttäjän token → 401 `AUTH_REQUIRED`, ja eväste poistetaan (002 H4–H10). Jo uusimiseen käytetty token mitätöi lisäksi käyttäjän kaikki refresh-tokenit (J7, 002 H6, H11).
- Frontend tekee vain yhden uusimisen kerrallaan, myös välilehtien välillä (vastaus A25), esim. selaimen Web Locks API:lla.

**Kirjaudu ulos — `POST /api/auth/logout`**
- **Vastaus (204):** aina, vaikka token olisi jo vanhentunut tai puuttuisi (002 O6). Käytössä oleva refresh-token mitätöidään (J8), ja eväste poistetaan.

**Suojattu pyyntö ilman kelvollista access-tokenia**
- Token puuttuu, sitä on muutettu tai käyttäjä on poistettu → 401 `AUTH_REQUIRED` (002 H1, H2, H8).
- Token on vanhentunut → 401 `TOKEN_EXPIRED` (002 H3). Frontend uusii tokenin ja toistaa pyynnön kerran.

### Oma tili (002, 003)

**Oma käyttäjä — `GET /api/me`**
- **Vastaus (200):** Me.

**Vaihda oma salasana — `PUT /api/me/password`**
- **Pyyntö:** `{ "currentPassword": string, "newPassword": string }`, molemmat tiivisteinä (K3b). Uuden salasanan pituuden tarkistaa frontend ennen tiivistystä (K3, 003 H7).
- **Vastaus (200):** AuthResult ja uusi refresh-eväste. Muut refresh-tokenit mitätöidään, mutta tämä laite pysyy kirjautuneena (J9, 003 O5).
- Väärä nykyinen salasana → 422 `WRONG_CURRENT_PASSWORD`, ja laskuri kasvaa (J2, 003 H12). Esto → 429 `TOO_MANY_ATTEMPTS` (003 H20).

**Vaihda oma sähköposti — `PUT /api/me/email`**
- **Pyyntö:** `{ "currentPassword": string, "newEmail": string }`.
- **Vastaus (200):** Me. Istunnot säilyvät (003 O10).
- Admin → 403 `FORBIDDEN` (003 H23). Väärä salasana → 422 `WRONG_CURRENT_PASSWORD` (H21). Käytössä oleva sähköposti → 409 `EMAIL_TAKEN`, väärä muoto → 422 `INVALID_EMAIL` (H22).

### Käyttäjät (003)

**Käyttäjälista — `GET /api/users`**
- **Vastaus (200):** taulukko User nimen mukaan aakkosjärjestyksessä, ilman poistettuja (003 O4). Sama lista toimii vuoron kuljettajavalintana (005).

**Lisää työntekijä — `POST /api/users`**
- **Pyyntö:** `{ "name": string, "email": string, "password": string }`. Annettu `role` ohitetaan, ja rooli on aina `Admin` (K7, 003 H9).
- **Vastaus (201):** User.

**Muokkaa työntekijää — `PUT /api/users/{id}`**
- **Pyyntö:** `{ "name": string, "email": string }`.
- **Vastaus (200):** User. SuperAdminin tietoja ei voi muokata tällä reitillä → 403 `SUPERADMIN_PROTECTED` (003 H17).

**Poista työntekijä — `DELETE /api/users/{id}`**
- **Vastaus (204).** Pehmeä poisto, tokenit mitätöidään ja tulevat vuorot poistetaan yhdessä transaktiossa (K8). SuperAdmin → 403 `SUPERADMIN_PROTECTED` (K9, 003 H10).

**Aseta työntekijän salasana — `PUT /api/users/{id}/password`**
- **Pyyntö:** `{ "newPassword": string }`.
- **Vastaus (204).** Mitätöi työntekijän refresh-tokenit ja poistaa kirjautumisen eston (J9, J10).
- Oma tili → 403 `OWN_PASSWORD_REQUIRES_CURRENT` (003 H11). Toinen SuperAdmin → 403 `SUPERADMIN_PROTECTED` (003 H16).

### Autot (004)

**Autolista — `GET /api/vehicles`**
- **Vastaus (200):** taulukko Vehicle nimen mukaan, ilman poistettuja (004 O4).

**Lisää auto — `POST /api/vehicles`**
- **Pyyntö:** kuvallinen lomake. **data:** `{ "name": string, "registrationNumber": string, "taxiNumber": string, "seats": number, "imageAlt"?: LocalizedText }`. `imageAlt` ilman kuvaa → 422 `FIELD_INVALID` (B9, 004 H14). Uusi auto on aina `InUse` (004 O2).
- **Vastaus (201):** Vehicle.

**Muokkaa autoa — `PUT /api/vehicles/{id}`**
- **Pyyntö:** sama kuin lisäyksessä, lisäksi `removeImage`. **Vastaus (200):** Vehicle. Auton oma rekisterinumero tai autonumero ei aiheuta virhettä (004 A3).

**Vaihda tila — `PUT /api/vehicles/{id}/status`**
- **Pyyntö:** `{ "status": vehicleStatus }`. **Vastaus (200):** Vehicle. Vuoroja ei poisteta (C4).

**Poista auto — `DELETE /api/vehicles/{id}`**
- **Vastaus (204).** Tuleva vuoro → 409 `VEHICLE_HAS_UPCOMING_SHIFTS`, vuoro kesken → 409 `VEHICLE_HAS_ACTIVE_SHIFT` (C5). Kuvatiedosto poistetaan (C8).

### Vuorot ja kalenteri (005)

**Kalenteri — `GET /api/calendar?from=YYYY-MM-DD&to=YYYY-MM-DD`**
- `from` ja `to` ovat päiviä, ja molemmat kuuluvat väliin. Päiviä on enintään `calendarMaxRangeDays` (V7): 62 päivää kelpaa, 63 → 422 `CALENDAR_RANGE_TOO_LONG` (005 A13, H18). Puuttuva parametri → 400 `INVALID_REQUEST`.
- **Vastaus (200):** `{ "from": string, "to": string, "shifts": [Shift], "dayNotes": [ { "date": string, "notes": [Note] } ] }`. Vuoro on mukana, jos se leikkaa väliä (V8, 005 A12). `dayNotes` sisältää välin päiville liitetyt muistiinpanot (011 O4).

**Autot nyt ajossa — `GET /api/vehicles/on-duty`**
- **Vastaus (200):** `{ "at": datetime, "onDuty": [ { "vehicle": { "id", "name", "taxiNumber" }, "driverName": string, "shiftId": string, "endsAt": datetime } ], "inService": [ { "id", "name", "taxiNumber" } ] }` (005 A15).

**Lisää vuoro — `POST /api/shifts`**
- **Pyyntö:** `{ "driverId": string, "vehicleId": string, "startsAt": datetime, "endsAt": datetime, "info"?: string }`.
- **Vastaus (201):** Shift. Luojaksi tallennetaan kutsuja (005 A1).

**Muokkaa vuoroa — `PUT /api/shifts/{id}`**
- **Pyyntö:** sama kuin lisäyksessä, kaikki kentät aina mukana.
- Tuleva vuoro: kaikki kentät voi muuttaa, ja vuoro tarkistetaan kuin uusi (005 O5).
- Kesken oleva vuoro: vain `endsAt` saa erota nykyisestä. Muu muutos → 409 `SHIFT_ONLY_END_EDITABLE` (005 H11).
- Päättynyt vuoro → 409 `SHIFT_ENDED` (005 H16).
- **Vastaus (200):** Shift.

**Poista vuoro — `DELETE /api/shifts/{id}`**
- **Vastaus (204).** Liitetyt muistiinpanot säilyvät ilman vuoroa (M7). Alkanut vuoro → 409 `SHIFT_ALREADY_STARTED` (005 H15), päättynyt → 409 `SHIFT_ENDED` (H16).

### Muistiinpanot (011)

**Muistiinpanot — `GET /api/notes?page=&vehicleId=&from=&to=`**
- **Vastaus (200):** sivutettu Note, uusin ensin (011 O9). `vehicleId` rajaa autoon. `from` ja `to` (päiviä) rajaavat muistiinpanot, joiden luontipäivä tai liitetty päivä on välillä. Päivät annetaan yhdessä: vain toinen → 400 `INVALID_REQUEST` (A117).

**Kirjoita muistiinpano — `POST /api/notes`**
- **Pyyntö:** `{ "content": string, "vehicleId"?: string, "shiftId"?: string, "date"?: string }`. Liitokset ovat toisistaan riippumattomia (011 O10).
- **Vastaus (201):** Note. Poistettu auto tai puuttuva vuoro → 422 `REFERENCE_NOT_FOUND` ja `details.field` (M3, 011 H3, H4).

**Muokkaa — `PUT /api/notes/{id}`**
- **Pyyntö:** sama kuin kirjoitettaessa. **Vastaus (200):** Note. Vain kirjoittaja (M5, 011 H5, H6).

**Poista — `DELETE /api/notes/{id}`**
- **Vastaus (204).** Kirjoittaja tai SuperAdmin.

### Blogi (006)

**Hallintalista — `GET /api/blog-posts?page=`**
- **Vastaus (200):** sivutettu BlogPost, uusin ensin. Kirjoittaja näkyy aina (B10, 006 A15).

**Julkaise — `POST /api/blog-posts`** (multipart)
- **data:** `{ "title": string, "content": string, "language": language, "showAuthorName": boolean, "imageAlt"?: string }`. `language` on oletuksena `fi` (B13). `imageAlt` ilman kuvaa → 422 `FIELD_INVALID` (B9, 006 H14).
- **Vastaus (201):** BlogPost. Osoitetunnus muodostetaan otsikosta (B12), ja kirjoittaja ja julkaisuaika asetetaan palvelimella (B5).

**Muokkaa — `PUT /api/blog-posts/{id}`** (multipart)
- **data:** sama kuin julkaistessa sekä `"removeImage"?: boolean`. Osoitetunnus ei muutu (B12). **Vastaus (200):** BlogPost.
- Vain kirjoittaja. SuperAdmin ei voi muokata toisen postausta → 403 `FORBIDDEN` (B4, 006 H3).

**Poista — `DELETE /api/blog-posts/{id}`**
- **Vastaus (204).** Kirjoittaja tai SuperAdmin. Kuvatiedosto poistetaan (B7).

**Blogi sivustolla — `GET /api/site/blog?page=`**
- **Vastaus (200):** sivutettu PublicBlogPost, uusin ensin, 10 sivulla (006 O2). Tyhjä blogi palauttaa tyhjän `items`-listan (006 A4).

**Yksi postaus — `GET /api/site/blog/{slug}`**
- **Vastaus (200):** PublicBlogPost. Tuntematon tai poistettu → 404 `BLOG_POST_NOT_FOUND` (006 H17, 010 H3). Postaus palautetaan aina kirjoituskielellään, joten reitillä ei ole `lang`-parametria (006 O6).

### Palvelut (007)

**Hallintalista — `GET /api/services`**
- **Vastaus (200):** taulukko Service järjestyksessä, myös piilotetut (007 O7).

**Lisää — `POST /api/services`** (multipart)
- **data:** `{ "title": LocalizedText, "description": LocalizedText, "visible": boolean, "imageAlt"?: LocalizedText }`. Uusi palvelu tulee viimeiseksi (007 O1). Pelkistä välilyönneistä koostuva englanninkielinen teksti tulkitaan puuttuvaksi (007 O8).
- **Vastaus (201):** Service. Osoitetunnus muodostetaan suomenkielisestä otsikosta (P7).

**Muokkaa — `PUT /api/services/{id}`** (multipart)
- **data:** sama kuin lisättäessä sekä `"removeImage"?: boolean`. Piilotus ja palautus tehdään `visible`-kentällä (007 A6). **Vastaus (200):** Service.

**Muuta järjestystä — `PUT /api/services/order`**
- **Pyyntö:** `{ "serviceIds": [string] }`, kaikki palvelut uudessa järjestyksessä. Puuttuva, ylimääräinen tai toistuva tunniste → 422 `FIELD_INVALID` (`field`: `serviceIds`).
- **Vastaus (200):** taulukko Service uudessa järjestyksessä (007 A7).

**Poista — `DELETE /api/services/{id}`**
- **Vastaus (204).** Kuvatiedosto poistetaan, ja muiden järjestys säilyy (007 A9).

**Palvelut sivustolla — `GET /api/site/services?lang=`**
- **Vastaus (200):** taulukko PublicService, vain näkyvissä olevat järjestyksessä (P3). Sama lista muodostaa navigaation Palvelut-valikon (P6). Tyhjä lista, kun palveluita ei ole (007 A10).

**Yksi palvelu — `GET /api/site/services/{slug}?lang=`**
- **Vastaus (200):** PublicService. Piilotettu tai tuntematon → 404 `SERVICE_NOT_FOUND` (007 H10, 010 H2).

### Ilmoitukset (008)

**Hallintalista — `GET /api/announcements`**
- **Vastaus (200):** taulukko Announcement, uusin ensin `visibleFrom`-ajan mukaan, myös tulevat ja vanhentuneet tilan kanssa (008 A8, O3, O6).

**Lisää — `POST /api/announcements`**
- **Pyyntö:** `{ "title": LocalizedText, "content": LocalizedText, "visibleFrom"?: datetime, "visibleUntil"?: datetime }`. `visibleFrom` on oletuksena nykyhetki, ja se saa olla menneisyydessä (008 O1).
- **Vastaus (201):** Announcement.

**Muokkaa — `PUT /api/announcements/{id}`**
- **Pyyntö:** sama, kaikki kentät mukana (`visibleUntil: null` = näkyy, kunnes poistetaan). **Vastaus (200):** Announcement.

**Poista — `DELETE /api/announcements/{id}`**
- **Vastaus (204).**

### Etusivu ja sivukartta (010)

**Etusivu — `GET /api/site/home?lang=`**
- **Vastaus (200):** `{ "announcements": [PublicAnnouncement], "services": [PublicService], "fleet": [FleetCard] }`.
- `announcements`: voimassa olevat, uusin ensin, enintään 5 (I4, 008 O4). Tyhjä lista, kun voimassa ei ole yhtään (010 A4).
- `fleet`: autot, joita ei ole poistettu, nimen mukaan, myös Huollossa olevat (C7).
- Kuljettajan esittely, Usein kysyttyä ja yhteystiedot ovat frontendin kiinteitä tekstejä, eivät API:n dataa (010 O13).

**Sivukartan tiedot — `GET /api/site/sitemap`**
- **Vastaus (200):** `{ "services": [ { "slug": string, "updatedAt": datetime } ], "blogPosts": [ { "slug": string, "language": language, "updatedAt": datetime } ] }`. Vain näkyvät palvelut. Frontend muodostaa tästä `sitemap.xml`:n molemmille kielille ([arkkitehtuuri.md](arkkitehtuuri.md)).

### Kyytitilaus (009)

**Lomakkeen valinnat — `GET /api/ride-orders/options`**
- **Vastaus (200):** `{ "canOrder": boolean, "maxPassengers": number, "vehicles": [ { "id": string, "name": string, "seats": number, "taxiNumber": string } ] }`. Vain Käytössä olevat autot (C6). `canOrder` on `false`, kun yksikään auto ei ole Käytössä (009 O6), ja `maxPassengers` on suurin paikkamäärä (R3).

**Lähetä kyytitilaus — `POST /api/ride-orders`**
- **Pyyntö:** `{ "name": string, "phone": string, "email": string, "pickupAddress": string, "destination": string, "pickupTime": datetime, "passengers": number, "vehicleId"?: string, "details"?: string, "consent": boolean, "language": language }`.
- IP-osoite, laite (`User-Agent`), suostumuksen aika ja luontiaika asetetaan palvelimella (R5). Selain lähettää pyynnön suoraan API:lle, jotta IP-osoite on tilaajan ([arkkitehtuuri.md](arkkitehtuuri.md), frontendin kielto 5).
- **Vastaus (201):** `{ "status": "New" }`. Tilauksen tunnistetta tai tietoja ei palauteta. Vastaus on sama, vaikka SuperAdminien ilmoitusviestin lähetys epäonnistuisi (R7, 009 A9).

**Hallintalista — `GET /api/ride-orders`**
- **Vastaus (200):** taulukko RideOrder: ensin Uudet noutoajan mukaan (aikaisin ensin), sitten käsitellyt käsittelyajan mukaan (uusin ensin) (009 O8).

**Yksi tilaus — `GET /api/ride-orders/{id}`**
- **Vastaus (200):** RideOrder. Pelkkä avaaminen ei muuta tilaa (R13). Sähköpostin "Avaa tilaus" -linkki osoittaa frontendin sivulle, joka hakee tilauksen tältä reitiltä kirjautumisen jälkeen (009 O10).

**Hyväksy — `POST /api/ride-orders/{id}/accept`**, **Hylkää — `POST /api/ride-orders/{id}/reject`**
- **Pyyntö:** `{ "message"?: string }` (R14).
- **Vastaus (200):** `{ "rideOrder": RideOrder, "emailSent": boolean }`. Jos tilaajan sähköposti epäonnistui, `emailSent` on `false`, `responseSentAt` on tyhjä, ja frontend kehottaa soittamaan tilaajalle (`rideOrder.phone`) (R12, 009 A10). Päätös pysyy voimassa.
- Jo käsitelty → 409 `RIDE_ORDER_ALREADY_DECIDED`; samanaikaisista päätöksistä vain ensimmäinen onnistuu (R11, 009 H14, H15). Hyväksyntä menneellä noutoajalla → 409 `PICKUP_TIME_PASSED` (R15, 009 H18).

### Julkiset asetukset

**`GET /api/settings`**
- **Vastaus (200):** Settings. Frontend käyttää näitä lomakkeiden rajoihin ja ohjeisiin eikä kovakoodaa lukuja.

## Statuskoodit

| Koodi | Milloin |
|---|---|
| 200, 201, 204 | Onnistui |
| 400 | Pyyntö on rakenteeltaan virheellinen: kenttä puuttuu, tyyppi on väärä, salasana ei ole tiiviste tai parametri on tuntematon |
| 401 | Ei kirjautunut, token ei kelpaa tai kirjautuminen epäonnistui |
| 403 | Kirjautunut, mutta ei oikeutta |
| 404 | Polun kohdetta ei löydy |
| 409 | Pyyntö on ristiriidassa nykytilan kanssa: muut vuorot, käytössä oleva tieto tai kohteen tila estää |
| 422 | Annetut arvot eivät kelpaa säännön mukaan |
| 429 | Liian monta yritystä (J2) tai tilausta (R6). Otsikko `Retry-After` ja `details.retryAfterSeconds` kertovat odotusajan. |
| 500 | Odottamaton virhe tai kuvan tallennus epäonnistui. Viestissä ei sisäisiä tietoja. |

Jako 400 ja 422 välillä: 400 syntyy jäsennyksessä ennen use casea (kenttä puuttuu tai on väärää tyyppiä). 422 syntyy, kun arvo on oikeaa tyyppiä mutta sääntö hylkää sen (pelkkiä välilyöntejä, liian pitkä, väärä muoto). Jako 409 ja 422 välillä: 409, kun muiden tietojen tai kohteen tila estää; 422, kun annetut arvot itsessään eivät kelpaa.

## Virhekoodit

Virhevastauksen `code` on vakaa tunniste, jonka frontend kääntää avaimeksi `errors.<CODE>` ([ui.md](ui.md)). Viesti voi muuttua, koodi ei.

### Yleiset

| Koodi | Status | Sääntö tai kriteeri |
|---|---|---|
| `INVALID_REQUEST` | 400 | K3b (001 H6, H7, H10; 003 H8), puuttuva kenttä (001 H4, 005 H7), tuntematon `lang` |
| `AUTH_REQUIRED` | 401 | J4, J5, J7, K10 (002 H1, H2, H4–H10) |
| `TOKEN_EXPIRED` | 401 | J3 (002 H3) |
| `FORBIDDEN` | 403 | K5, K12, K13, C1, V5, B4, P2, I3, R8, R11, M5 |
| `FIELD_INVALID` | 422 | C2, V1, B1, B9, M1, P1, I1, R1, R14, 003 O3, 009 O1. `details`: `field`, `reason`, `min`, `max` |
| `REFERENCE_NOT_FOUND` | 422 | V4 (005 H8), M3 (011 H3, H4). `details.field` |
| `INTERNAL_ERROR` | 500 | – |

### Kohdetta ei löydy (404)

| Koodi | Kriteeri |
|---|---|
| `USER_NOT_FOUND` | 003 H13 |
| `VEHICLE_NOT_FOUND` | 004 H10 |
| `SHIFT_NOT_FOUND` | 005 H19 |
| `NOTE_NOT_FOUND` | 011 H8 |
| `BLOG_POST_NOT_FOUND` | 006 H11, H17; 010 H3 |
| `SERVICE_NOT_FOUND` | 007 H9, H10; 010 H2 |
| `ANNOUNCEMENT_NOT_FOUND` | 008 H7 |
| `RIDE_ORDER_NOT_FOUND` | 009 H17 |

### Kirjautuminen ja käyttäjät

| Koodi | Status | Sääntö |
|---|---|---|
| `LOGIN_FAILED` | 401 | J1 (001 H1–H3) |
| `TOO_MANY_ATTEMPTS` | 429 | J2 (001 H8, H9; 003 H20) |
| `WRONG_CURRENT_PASSWORD` | 422 | K6, K13 (003 H12, H21) |
| `INVALID_EMAIL` | 422 | K2 (001 H5, 003 H5, H19, H22) |
| `EMAIL_TAKEN` | 409 | K1 (003 H3, H4, H14, H18, H22) |
| `SUPERADMIN_PROTECTED` | 403 | K5, K9, K12, K13 (003 H10, H16, H17) |
| `OWN_PASSWORD_REQUIRES_CURRENT` | 403 | K5, K6 (003 H11) |

### Autot ja vuorot

| Koodi | Status | Sääntö |
|---|---|---|
| `REGISTRATION_NUMBER_TAKEN` | 409 | C3 (004 H6, H7) |
| `TAXI_NUMBER_TAKEN` | 409 | C3 (004 H12) |
| `VEHICLE_HAS_UPCOMING_SHIFTS` | 409 | C5 (004 H8) |
| `VEHICLE_HAS_ACTIVE_SHIFT` | 409 | C5 (004 H9) |
| `VEHICLE_ON_SHIFT` | 409 | V2 (005 H3, H13, H17) |
| `DRIVER_ON_SHIFT` | 409 | V3 (005 H4, H13) |
| `VEHICLE_IN_SERVICE` | 409 | V4, C4 (005 H9) |
| `INVALID_TIME_RANGE` | 422 | V1, I2 (005 H5, 008 H5) |
| `SHIFT_TOO_LONG` | 422 | V1 (005 H6, H14) |
| `SHIFT_START_IN_PAST` | 422 | V9 (005 H10) |
| `SHIFT_END_IN_PAST` | 422 | V9 (005 H12) |
| `SHIFT_ONLY_END_EDITABLE` | 409 | V9 (005 H11) |
| `SHIFT_ALREADY_STARTED` | 409 | V9 (005 H15) |
| `SHIFT_ENDED` | 409 | V9 (005 H16) |
| `CALENDAR_RANGE_TOO_LONG` | 422 | V7 (005 H18) |

### Blogi, palvelut ja kuvat

| Koodi | Status | Sääntö |
|---|---|---|
| `IMAGE_TOO_LARGE` | 422 | B2 (006 H6, 007 H7) |
| `IMAGE_TYPE_NOT_ALLOWED` | 422 | B2 (006 H7, H8; 007 H7) |
| `TOO_MANY_IMAGES` | 422 | B2, 006 O4 (006 H9) |
| `IMAGE_UNREADABLE` | 422 | B8 (006 H15, 007 H8) |
| `IMAGE_SAVE_FAILED` | 500 | B2 (006 H12, 007 H8) |
| `FINNISH_TEXT_REQUIRED` | 422 | P1, I1 (007 H3, 008 H3) |
| `SERVICE_TITLE_TAKEN` | 409 | P4 (007 H5, H6) |

### Kyytitilaus

| Koodi | Status | Sääntö |
|---|---|---|
| `CONSENT_REQUIRED` | 422 | R9 (009 H9) |
| `PICKUP_TIME_OUT_OF_RANGE` | 422 | R2 (009 H4) |
| `PASSENGERS_OUT_OF_RANGE` | 422 | R3 (009 H5). `details.max` |
| `PASSENGERS_EXCEED_VEHICLE` | 422 | R3 (009 H6). `details.max` |
| `VEHICLE_NOT_AVAILABLE` | 422 | C6 (009 H7) |
| `NO_VEHICLES_AVAILABLE` | 409 | R3, 009 O6 (009 H8) |
| `TOO_MANY_RIDE_ORDERS` | 429 | R6 (009 H10) |
| `RIDE_ORDER_ALREADY_DECIDED` | 409 | R8, R11 (009 H14, H15) |
| `PICKUP_TIME_PASSED` | 409 | R15 (009 H18) |

## Tietoja, joita API ei koskaan palauta

- Salasanaa, salasanan tiivistettä, refresh-tokenia (paitsi evästeessä) tai refresh-tokenin tiivistettä.
- Kirjautumattomalle: käyttäjien nimiä tai sähköposteja, vuoroja, muistiinpanoja (011 H9), kyytitilauksia, autojen rekisterinumeroita tai tiloja (C7).
- Julkisessa blogivastauksessa: kirjoittajan tunnistetta tai piilotettua nimeä (B10, 006 H13).
- Julkisella sivustolla: piilotettuja palveluita (007 H10), tulevia tai vanhentuneita ilmoituksia (008 H8) tai ilmoitusten aikoja ja kirjoittajia (008 O7, O9).
- Kyytitilauksen tietoja kenellekään muulle kuin SuperAdminille (R8). Tilaaja ei saa vastauksessa edes tilauksen tunnistetta.
- Virheen yhteydessä pinon jälkiä, tietokannan virheviestejä tai tiedostopolkuja.
- Asetuksista salaisuuksia: JWT-avaimia, tietokannan tai SMTP:n tunnuksia.

## Kysymykset ja vastaukset

Numerointi jatkuu (edellinen A91). Kirjoita vastaus Vastaus-sarakkeeseen; tyhjä = edetään oletuksella.

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A92 | Lähetetäänkö blogipostauksen ja palvelun kuva samassa pyynnössä tekstien kanssa vai omalla reitillään? | Samassa pyynnössä (`multipart/form-data`: `data` ja `image`). Silloin postausta ei synny ilman kuvaa, jos kuvan käsittely epäonnistuu (006 H12), eikä levylle jää kuvia ilman postausta. | Postaus voi olla myös kuvaton (asiakas 2026-12-23). → Samassa pyynnössä, `image` valinnainen. |
| A93 | Speksi 009 O11 sanoo, että yli kuukauden vanhat kyytitilaukset poistetaan kerran **tunnissa**, mutta arkkitehtuurin oletus A81 sanoi kerran **vuorokaudessa**. Kumpi? | Kerran tunnissa, kuten speksi. Korjataan arkkitehtuuri.md (kielto 12 ja Valmis). Cron-ajo on kevyt, ja tilaus on järjestelmässä enintään tunnin yli kuukauden. | Kerran vuorokaudessa parempi (asiakas 2026-12-23). Speksin 009 O11 korjattu. |
| A94 | Palautetaanko autolistalla (`GET /api/vehicles`) autoon liitetyt muistiinpanot suoraan, vai haetaanko ne erikseen? | Suoraan autolistan mukana (`notes`). Autoja on vähän, joten yksi pyyntö riittää (011 O4). | Oletus |
| A115 | Miten rajapinta toimii tapauksissa, joita dokumentti ei kerro? | Suomenkielisen tekstin puuttuva `fi`-avain → 422 `FINNISH_TEXT_REQUIRED`; muu puuttuva kenttä → 400 ja tyhjä teksti → 422. `lang` on pakollinen `/api/site`-reiteillä. Tuntematon blogin kieli → 400. Henkilömäärä 2,5 → 422 `PASSENGERS_OUT_OF_RANGE`. Muistiinpanon vanha liitos poistettuun autoon säilyy, kun muistiinpanoa muokataan. Sähköposti lähtee jokaiselle SuperAdminille erikseen. | Edetään oletuksella (2026-12-24) |
| A117 | Mitä muistiinpanojen haku tekee, jos annetaan vain `from` tai vain `to`? | Pyyntö hylätään (400 `INVALID_REQUEST`). Frontend lähettää aina molemmat. | Edetään oletuksella (2026-12-24) |
