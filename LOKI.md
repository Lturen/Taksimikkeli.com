# Työloki — Taksimikkeli

Uusin merkintä ylimpänä. Jokainen merkintä kertoo, mitä tehtiin, mitä päätettiin ja mikä on seuraava askel. Työtapa: [AGENTS.md](AGENTS.md).

## Seuraava askel

**Speksit 001–011 on toteutettu backendissä ja frontendissä.** Ennen julkaisua:

1. Asiakas tarkistaa tekstit (A118): tietosuojaseloste, kuljettajan esittely ja Usein kysyttyä, molemmilla kielillä (`web/app/i18n/`).
2. SuperAdmin täydentää Caddyn rekisteri- ja autonumeron ja paikkamäärän. Sivustolla näkyy nyt paikkamerkki "Autonumero 0".
3. SuperAdmin tarkistaa seedin palveluluonnokset ja asettaa ne näkyviin. Siihen asti etusivulla lukee "Palvelut päivitetään pian".
4. Kokeillaan oikeaa SMTP-palvelinta ja Google Analyticsin tunnusta.
5. Käyttöönotto: [README.md](README.md), Käyttöönotto tuotannossa.
6. SuperAdmin lisää autoille kuvat. Rekisterikilpi rajataan pois. Asiakas päättää samalla, saako kilpi näkyä etusivun nykyisessä Mercedes-kuvassa.

---

## 2026-12-25 — Uudistettu ulkoasu

- Asiakas pyysi nykyaikaisempaa ilmettä. Uudistettu etusivu, palvelun sivu, blogi, kyytitilauslomake ja kevyesti myös hallinta. Periaatteet: ui.md, Ulkoasu ja brändi.
- Tekstit, osioiden järjestys, rajapinta ja säännöt eivät muuttuneet. Ei uusia paketteja.
- Edetty oletuksella: A121 (ui.md).
- Kokeiltu Firefoxilla testikantaa vasten: etusivu 1366 ja 390 px, tilauslomake 1100 ja 360 px, palvelu, blogi ja hallinnan autolista 1100 px. Frontendin 160 testiä läpi.

## 2026-12-24 — Speksi 005: kalenterin aikajana

- Asiakas pyysi kalenterin päiviin kellonajat. Joka päivässä on nyt aikajana 0–24, jossa vuorot ovat palkkeina ja samanaikaiset vuorot vierekkäin. Vuorojen tiedot ja painikkeet ovat aikajanan alla.
- Muutos on vain frontendissä: `DayTimeline.tsx` ja `dayLanes.ts`. Rajapinta ja säännöt eivät muuttuneet.
- Edetty oletuksella: A120 (ui.md).
- Kokeiltu Firefoxilla testikantaa vasten leveydellä 1600 ja 390 px.

## 2026-12-24 — Speksi 004: auton kuva

- Asiakas pyysi, että autolle voi lisätä kuvan. Uusi sääntö C8 ja muutos sääntöihin C7 ja B11. Speksiin 004 lisätty A11–A15 ja H13–H15.
- Backend: auton lisäys ja muokkaus ovat nyt kuvallisia lomakkeita (rajapinta.md), ja kuvat tallennetaan kansioon `autot/`. Migraatio `auton_kuva`, ajettu testi- ja kehityskantaan.
- Frontend: kuvan lisäys, vaihto ja poisto auton lomakkeella. Kuva näkyy autolistalla ja sivuston kaluston kortissa.
- Edetty oletuksella: A119 (004).
- Testien muutokset: autoja lisäävät API-testit lähettävät lomakkeen JSON:n sijaan. Korjattu ilmoitusten testin tyyppivirhe, jonka `npm run typecheck` löysi.
- Etusivu kokeiltu Firefoxilla testikantaa vasten leveydellä 1280 ja 390 px. Hallinnan lomake on testattu vain automaattisilla testeillä.

## 2026-12-24 — Frontend: speksit 001–011

- Tehty kansio `web/app/`: julkiset sivut kahdella kielellä palvelimella piirrettyinä, hallinnan sivut, istunto ja tokenin uusiminen, evästeruutu, hakukonetiedot, sivukartta ja `robots.txt`.
- Tehty `web/public/`: fontit lisensseineen, kuvat WebP:nä, oletuskuva someen ja favicon (A103, asiakas hyväksyy).
- Kokeiltu tuotantokäännöstä Firefoxilla oikeaa API:a ja testikantaa vasten: kirjautuminen, auto, vuoro, muistiinpano, palvelu kuvalla, postaus, kyytitilaus, hyväksyntä, järjestys, poisto ja uloskirjautuminen. Kokeillut sivut mahtuvat 360 px leveyteen.
- Selainkoe löysi vian, jota testit eivät nähneet: ennen JavaScriptin latautumista lähetetty lomake vei henkilötiedot osoitteeseen. Korjattu, ja siitä on testi.
- Testien muutokset: `@date-fns/tz` ladataan ennen kellon korvaamista, aikaraja on 30 s, uloskirjautumisen testi tarkistaa etusivun, ja uusi testi lomakkeen lähetyksestä.
- Päätetty: linkit julkiselta sivulta hallintaan lataavat koko sivun, jottei Google Analytics seuraa hallinnan käyttöä.
- Päätetty: tiedosto `RequireSuperAdmin.tsx` jäi pois, koska `adminLoader` tarkistaa roolin ennen hakua.
- Edetty oletuksella: A118 (ui.md).
- Ei tehty: keskeneräinen lomake ei säily, jos istunto päättyy kesken kirjoittamisen (ui.md: "jos mahdollista").
- Värien kontrastit laskettu: tekstit vähintään 4,8:1 ja sinisen painikkeen iso lihavoitu teksti 3,4:1 (WCAG AA täyttyy).
- Frontendin 155 testiä, tyypit, lint ja käännös läpi.

## 2026-12-24 — Speksi 011: muistiinpanot

- Domain: `Note` ja portti `NoteRepository`.
- Application: `CreateNote`, `UpdateNote`, `DeleteNote` ja `ListNotes`. Muistiinpanot näkyvät nyt myös kalenterissa (005) ja autolistalla (004). Vuoron poisto irrottaa muistiinpanon (M7).
- Tietokanta: migraatio `muistiinpanot`.
- API: `/api/notes`.
- Muutettu: `ListVehicles` tarvitsee kutsujan, koska muistiinpanossa on tieto, saako kutsuja muokata sitä. Kahta testiä muutettiin tämän takia.
- Edetty oletuksella: A117 (rajapinta.md).
- Kaikki backendin testit läpi. Backend on valmis.

## 2026-12-24 — Speksi 010: julkinen sivusto (backend)

- Application: `GetPublicSettings` (vain asetukset.md:n julkiset arvot) ja `GetSitemap`. Etusivun tiedot valmistuivat jo speksissä 008.
- API: `GET /api/settings` ja `GET /api/site/sitemap`.
- Speksin 010 backend-testit läpi. Navigaatio, kieli ja evästeruutu tehdään kansiossa `web/`.

## 2026-12-24 — Speksi 009: kyytitilaus

- Domain: `RideOrder`, `RideOrderStatus` ja portti `RideOrderRepository`.
- Application: `SubmitRideOrder`, `AcceptRideOrder`, `RejectRideOrder`, `ListRideOrders`, `GetRideOrder`, `GetRideOrderOptions` ja `PurgeOldRideOrders`.
- Infrastructure: `SmtpEmailSender`, `ConsoleEmailSender` ja `renderEmail`. Migraatio `kyytitilaukset`.
- API: `/api/ride-orders`. Odotusaika on nyt otsikossa `Retry-After` myös kirjautumisen estossa (001).
- Komento `npm run purge:ride-orders`.
- Uusi asetus `EMAIL_MODE` on lisättävä jokaiseen `.env`-tiedostoon, muuten palvelin ei käynnisty. Arvolla `smtp` tarvitaan myös `SMTP_*`, `EMAIL_FROM` ja `EMAIL_REPLY_TO`.
- Päätetty: sähköpostit lähetetään vasta, kun tilaus tai päätös on tallessa. Lokiin menee lähetysvirheestä vain koodi, koska palvelimen virheviestissä voi olla tilaajan osoite (kielto 9).
- Päätetty: selaimen tunnisteesta tallennetaan enintään 500 merkkiä, koska kävijä voi lähettää otsikossa mitä tahansa.
- Speksin 009 backend-testit läpi. Oikeaa SMTP-palvelinta ei ole kokeiltu.

## 2026-12-24 — Speksi 008: ilmoitukset

- Domain: `Announcement` ja portti `AnnouncementRepository`. Minuutin tarkkuuden tarkistus on nyt yhteinen vuorojen kanssa (`domain/shared/time.ts`).
- Application: `CreateAnnouncement`, `UpdateAnnouncement`, `DeleteAnnouncement`, `ListAnnouncements` ja `GetFrontPage` (etusivun ilmoitukset, palvelut ja kalusto).
- Tietokanta: migraatio `ilmoitukset`.
- API: `/api/announcements` ja `GET /api/site/home`.
- Speksin 008 backend-testit läpi, samoin 004 A10 (kaluston kortit).

## 2026-12-24 — Speksi 007: palvelut

- Domain: `LocalizedText` (P1, I1), `ServiceOffering` ja portti `ServiceOfferingRepository`. Kuvan numeron laskenta (A112) on nyt yhteinen blogin kanssa.
- Application: `CreateService`, `UpdateService`, `DeleteService`, `ReorderServices`, `ListServices`, `ListPublicServices`, `GetServiceBySlug` ja `SeedServices`.
- Tietokanta: migraatio `palvelut`. Otsikon uniikki indeksi `lower(title_fi)` (P4) on kirjoitettu käsin.
- API: `/api/services` ja `/api/site/services`.
- `npx prisma db seed` luo nyt myös kuusi palvelua piilotettuina (O9). SuperAdminin on tarkistettava luonnostekstit ennen niiden näyttämistä.
- Päätetty: palvelun nimet ja järjestys varataan yhdellä lukolla, ja lukko otetaan aina ennen palvelun riviä, joten samanaikaiset muutokset eivät jää ristiin.
- Speksin 007 backend-testit läpi.

## 2026-12-24 — Speksi 006: blogi

- Domain: `Slug` (P7, B12, A111), `Language`, `Image` (B2, B11), `BlogPost` ja portti `BlogPostRepository`. Tekstikenttien pituuden tarkistus on nyt yhteinen (`domain/shared/text.ts`), ja myös `Vehicle` ja `Shift` käyttävät sitä.
- Application: `PublishPost`, `EditPost`, `DeletePost`, `ListPosts`, `ListPublicPosts` ja `GetPost`. Kuvan tallennus ja siivous ovat tiedostossa `application/shared/images.ts`, jota myös palvelut (007) voivat käyttää.
- Infrastructure: `SharpDiskImageStore` ja migraatio `blogi`.
- API: `/api/blog-posts`, `/api/site/blog` ja kuvat osoitteesta `/kuvat`.
- Uudet asetukset `UPLOADS_DIR`, `IMAGE_MAX_WIDTH_PX` ja `IMAGE_WEBP_QUALITY` on lisättävä jokaiseen `.env`-tiedostoon, muuten palvelin ei käynnisty.
- Päätetty: uusi kuvatiedosto poistetaan, jos tallennus hylätään tai kaatuu. Vanha poistetaan vasta, kun muutos on tallessa.
- Päätetty: kuvan tyyppi tunnistetaan tiedoston ensimmäisistä tavuista eikä `sharp`illa (arkkitehtuuri.md päivitetty).
- Päätetty: tietokantatransaktion aikaraja on 30 s (Prisman oletus 5 s), koska kuva käsitellään transaktion aikana.
- Speksin 006 backend-testit läpi, samoin 003 A3 (poistetun työntekijän postaus säilyy). Speksien 001–005 testit läpi, paitsi 004 A10 (010) sekä 005 A10 ja A11 (011). Build, lint ja Prettier puhtaita.

## 2026-12-24 — Speksi 005: vuorokalenteri

- Domain: `TimeRange` (V1, V8), `Shift` (V9, V10) ja portti `ShiftRepository`.
- Application: `CreateShift`, `UpdateShift`, `DeleteShift`, `GetCalendar` ja `GetVehiclesOnDuty`. `DeleteEmployee` poistaa tulevat vuorot (K8), ja `DeleteVehicle` hylkää auton, jolla on tuleva tai kesken oleva vuoro (C5).
- Tietokanta: migraatio `vuorot`. Exclusion constraintit autolle ja kuljettajalle (V2, V3) on kirjoitettu käsin, ja niillä on oma testi `tests/infrastructure/PrismaShiftRepository.test.ts`.
- API: `/api/shifts`, `GET /api/calendar` ja `GET /api/vehicles/on-duty`. `notes` ja `dayNotes` ovat tyhjiä speksiin 011 asti.
- Päätetty: kuljettajan, auton ja vuoron rivit varataan aina tässä järjestyksessä, joten samanaikainen poisto ei jätä vuoroa poistetulle eivätkä lukitukset jää ristiin.
- Päätetty: kesken vuoron huoltoon siirretty auto näkyy sekä ajossa että huollossa.
- Korjattu: testien `helsinkiTime` laski päivän alun koneen omalla aikavyöhykkeellä. Testit käyttävät nyt oikeaa toteutusta `ZonedLocalTime`.
- Speksin 005 testit läpi, paitsi A10 ja toinen A11-testi, jotka tarvitsevat muistiinpanot (011).

## 2026-12-24 — Mercedeksen rekisterinumero seediin

- Seedissä on nyt Mercedeksen oikea rekisterinumero LSK-149 paikkamerkin `XXX-001` tilalla (004 O1, A47). Caddyn rekisteri- ja autonumero sekä kummankin paikkamäärä odottavat vielä asiakkaan tietoja.

## 2026-12-24 — Testit spekseille 005–011 ja frontendille

- Testit kirjoitettu kaikista speksien A- ja H-kriteereistä: Domain, use caset, sähköpostien pohjat, API ja frontend. Skriptillä tarkistettu, että jokaiseen kriteeriin viitataan testissä ja jokaisella virhekoodilla on API-testi.
- Domain-testit on ajettu kertakäyttöistä toteutusta vasten: kaikki 232 läpi. Muita uusia testejä ei ole ajettu toteutusta vasten.
- Pohjat valmiiksi: 25 uutta lukuasetusta ja `COMPANY_NAME`, portit `EmailSender`, `ImageStore` ja `LocalTime`, paketit `sharp`, `multer` ja `nodemailer` sekä kansion `web/` asetukset ja testien apuluokat.
- Uudet asetukset on lisättävä jokaiseen `.env`-tiedostoon (mallit `server/.env.example`ssa), muuten palvelin ei käynnisty.
- Edetty oletuksella: A110–A116 (Domain.md, arkkitehtuuri.md, rajapinta.md, ui.md). Asiakkaan tai tekijän kannattaa katsoa ainakin A112.
- `npm audit`: `web/` 0; `server/` 4 vakavaa, jotka tulevat Prisman komentorivityökalun mukana. Korjaus vaatisi Prisman pääversion vaihdon, joten sitä ei tehty.
- Tila: `server/` 391 läpi, 261 punaista, 4 `todo` (siirretty frontendin testeihin) ja 21 tiedostoa, jotka eivät lataudu puuttuvan koodin takia. `web/` kaikki punaisia, koska `web/app/` puuttuu. Speksien 001–004 vanhat testit vihreitä, lint ja Prettier puhtaita, `server/` kääntyy.

## 2026-12-24 — Speksi 004: autot

- Testit ensin: Domain `Vehicle`, use caset ja API `spec004-autot.test.ts`. Punaiset puuttuvasta toteutuksesta, sitten koodi.
- Domain: `Vehicle` (C2), `VehicleStatus`, `vehicleViolations` ja portti `VehicleRepository`.
- Application: `CreateVehicle`, `UpdateVehicle`, `SetVehicleStatus`, `DeleteVehicle`, `ListVehicles`, `SeedVehicles` ja `GetFleet` (C7).
- Tietokanta: migraatio `autot`. Rekisterinumeron ja autonumeron uniikit indeksit koskevat vain poistamattomia autoja (C3, A45), joten ne on kirjoitettu käsin SQL:nä.
- API: `/api/vehicles`. Hylkäyksen lähetys siirrettiin yhteiseen tiedostoon `sendViolation.ts`.
- Asetukset: `VEHICLE_NAME_MAX_LENGTH`, `REGISTRATION_NUMBER_MAX_LENGTH`, `TAXI_NUMBER_MAX_LENGTH` ja `MAX_SEATS`. Ne on lisättävä jokaiseen `.env`-tiedostoon, muuten palvelin ei käynnisty.
- Seed: `npx prisma db seed` (`src/cli/seed.ts`). Kokeiltu kahdesti testikantaa vasten.
- Päätetty: seed luo autot vain, kun taulussa ei ole yhtään autoa, edes poistettua. Näin uusi ajo ei kumoa SuperAdminin korjauksia eikä poistoja (004 O1). Paikkamerkkirekisterinumerot ovat `XXX-001` ja `XXX-002`.
- Testit: 387 läpi, 14 `todo` (odottavat frontendiä tai speksejä 005, 006 ja 010). Build, lint ja Prettier puhtaita.

## 2026-12-24 — Speksi 001: yritysrajan kilpailutilanne (J2)

- Todistettu testeillä: kymmenen samanaikaista väärää yritystä ohitti viiden yrityksen rajan sekä kirjautumisessa että salasanan vaihdossa.
- Korjattu: laskuri varataan sähköpostin mukaan transaktion ajaksi (`LoginAttemptRepository.findByEmailForUpdate`, PostgreSQL:n `pg_advisory_xact_lock`). Rivilukko ei riitä, koska tuntemattomalla sähköpostilla ei ole vielä riviä (001 O5). Käytössä kirjautumisessa, oman salasanan ja sähköpostin vaihdossa sekä salasanan asetuksessa.
- Lukitusjärjestys on aina ensin käyttäjän rivi, sitten laskuri. Kirjautuminen lukitsee vain laskurin.
- arkkitehtuuri.md: J2 lisätty tietokannan suojien taulukkoon.
- Testit: 304 läpi, 8 `todo`. Build, lint ja Prettier puhtaita.

## 2026-12-24 — Speksi 003: käyttäjien hallinta

- Testit ensin: Domain `User`, kahdeksan use casea, komento ja API `spec003-kayttajien-hallinta.test.ts`. Punaiset puuttuvasta toteutuksesta, sitten koodi.
- Domain: `User.updateDetails`, `changeEmail`, `changePasswordHash`, `markDeleted` ja `toProps`; `emailTaken`. `UserRepository` sai metodit `listActive` ja `findByIdForUpdate`, ja `add` ja `save` palauttavat `Result`in.
- Application: `ListUsers`, `CreateEmployee`, `UpdateEmployee`, `DeleteEmployee`, `SetEmployeePassword`, `ChangeOwnPassword`, `ChangeOwnEmail` ja `ResetSuperAdminPassword`. Yhteiset osat: `requireSuperAdmin`, `findEmployeeForUpdate`, `verifyCurrentPassword` (J2) ja `replacePassword` (J9, J10).
- API: `/api/users`, `PUT /api/me/password` ja `PUT /api/me/email`. Istunnon vastaus ja eväste siirrettiin tiedostoon `sessionResponse.ts`, koska myös salasanan vaihto palauttaa ne.
- Komento `npm run reset-superadmin-password` (K11). Salasanan kysyminen on yhteinen `create-superadmin`-komennon kanssa (`cli/prompt.ts`). Molemmat kokeiltu oikeassa päätteessä testikantaa vasten.
- Päätetty: käyttäjän rivi varataan muutoksen ajaksi (`FOR NO KEY UPDATE`). Ilman sitä samanaikainen muokkaus kumosi salasanan vaihdon, ja salasanan vaihto palautti poistetun käyttäjän. Kummallekin on testi.
- Päätetty: uniikin indeksin virhe muutetaan koodiksi `EMAIL_TAKEN` repositoriossa (H14).
- Päätetty: puuttuva nykyinen salasana (H21) on 400 `INVALID_REQUEST` kuten muutkin puuttuvat kentät. Laskuri nollautuu vasta, kun vaihto onnistuu, joten hylkäys (`EMAIL_TAKEN`) ei nollaa sitä.
- Päätetty: komento vastaa työntekijän sähköpostiin "SuperAdminia ei löydy", koska työntekijän salasanan asettaa SuperAdmin (K5).
- Tehty myös 002 A8 SuperAdminin toiminnolla ja J9.
- Testit: 301 läpi, 8 `todo` (001 A5, 002 A4 ja A10 sekä 003 H7 frontendissä; 003 A3 kahdesti, A10 ja H15 spekseissä 005 ja 006). Build, lint ja Prettier puhtaita.
- Havaittu: kirjautumisen laskuri (J2) luetaan ja tallennetaan ilman lukkoa, joten monta samanaikaista kirjautumisyritystä voi laskea yhdeksi ja ohittaa viiden yrityksen rajan. Koskee speksiä 001. Korjattu samana päivänä (ks. yllä).

---

## 2026-12-24 — Speksi 002: tokenit ja uloskirjautuminen

- Testit ensin: Domain `RefreshToken`, use caset `RefreshSession`, `Logout`, `GetCurrentUser` (yhteinen `fakes/authFixture.ts`) ja API `spec002-tokenit-ja-uloskirjautuminen.test.ts`. Punaiset oikeista syistä, sitten koodi.
- Domain: `RefreshToken.isExpired`, `isUsable`, `markReplaced` (J6) ja `revoke` (J8). Portit: `RefreshTokenRepository` (`findByHash`, ehdollinen `replace`, `save`, `revokeAllForUser`) ja `TokenService` (`verifyAccessToken`, `hashRefreshToken`, rooli tokeniin).
- Application: `issueSession` (yhteinen kirjautumiselle ja uusimiselle), `RefreshSession`, `Logout`, `GetCurrentUser`, `CurrentUser`.
- Infrastructure: JWT:ssä `sub`, `role`, `iat`, `exp` (002 A2); tarkistus vain HS256 ja kello parametrina (`clockTimestamp`). Korvaus `updateMany`-ehdolla, joten rinnakkaisista uusimisista vain yksi onnistuu (H11).
- API: `POST /api/auth/refresh` (epäonnistuessa eväste poistetaan), `POST /api/auth/logout` (aina 204), `GET /api/me` ja middleware `authenticate`.
- Päätetty: rooli on tokenissa (002 A2), mutta sitä ei lueta (kielto 8; A8). A1 ja A8 testataan reitillä `GET /api/me`, koska kalenteria ja SuperAdminin toimintoja ei vielä ole; A8:n täysi testi speksissä 003.
- Testit: 181 läpi, 3 `todo` (001 A5, 002 A4 ja A10 frontendissä). H11 ajettu 5 kertaa vakaasti. Build, lint ja Prettier puhtaita.

---

## 2026-12-24 — A105: sähköposti enintään 100 merkkiä

- Käyttäjä vastasi A105: enintään 100 merkkiä, muuten oletus (`@` pakollinen ja sen jälkeen piste). A106–A108 oletuksella.
- Raja on asetus `EMAIL_MAX_LENGTH=100` (kielto 7): päivitetty K2 (Domain.md), asetukset.md (julkinen `emailMaxLength`), rajapinta.md, `.env.example`, `Settings` ja `EnvSettings`.
- `Email.create(raw, { maxLength })` ja uusi `Email.restore(value)`: tietokannasta luettua sähköpostia ei tarkisteta uudelleen, joten rajan muutos ei riko vanhoja käyttäjiä.
- Testit ensin (5 punaista), sitten koodi: 121 läpi, 1 `todo`. Build, lint ja Prettier puhtaita.

## 2026-12-24 — Speksin 001 viimeistely

- A105–A108: ei vastauksia, edetään oletuksilla.
- Käynnistys: `SystemClock`, `ConsoleLogger` (JSON-rivit), `EnvSettings` (tarkistaa asetukset käynnistyksessä ja kertoo virheelliset avaimet ilman arvoja) ja `main.ts`. Komennot `npm run dev`, `build` ja `start`; `tsconfig.build.json` kääntää vain `src/`:n. `createApp` sai asetuksen `trustProxy` (kielto 13).
- Komento `npm run create-superadmin`: logiikka `cli/createSuperAdminCommand.ts` (testattava ilman päätettä), pääte `cli/terminalPrompt.ts` (piilotettu salasana) ja käynnistys `cli/createSuperAdmin.ts`. Testit `tests/cli/` (A107): 001 A11, H11–H14. Kokeiltu oikeassa päätteessä: salasana ei näy, kantaan bcrypt (kustannus 12).
- Päätetty: komento kysyy salasanan kahdesti, ja pituus lasketaan merkkeinä (`[...password].length`). Frontendin on laskettava samoin (K3).
- J1: `PasswordHasher.verify` hyväksyy `null`-tiivisteen ja ajaa silloin vertailun satunnaista tiivistettä vastaan, joten tuntematon ja poistettu käyttäjä vastaavat yhtä hitaasti kuin väärä salasana.
- ESLint (`eslint.config.js`: kerrosten suunta, `any` kielletty), Prettier (`printWidth` 100) ja arkkitehtuuritesti (`tests/architecture.test.ts`, myös `new Date()` Domainissa ja Applicationissa).
- TypeScript kiinnitetty versioon 6.0.3, koska `typescript-eslint` ei tue TypeScript 7:ää.
- README: `.env.test` ja `npm run db:migrate:test`.
- Tarkistukset: build, lint ja Prettier puhtaita; testit 116 läpi, 1 `todo` (001 A5 frontendissä); Domain-testit 1,3 s.
- Avoinna: englanninkieliset virheviestit (`Accept-Language`, rajapinta.md) tehdään, kun virhekoodeja on enemmän.

---

## 2026-12-23 — Speksin 001 Infrastructure ja API

- PostgreSQL 18 alustettu; kannat `taksimikkeli` ja `taksimikkeli_test` (btree_gist mukana). Yhteys Unix-socketin kautta omalla käyttäjällä.
- Prisma 7 + `@prisma/adapter-pg` + `pg` (A109). `.env` luetaan `prisma.config.ts`:ssä ja `vitest.config.ts`:ssä Noden `process.loadEnvFile`illa, ei dotenvillä. Generoitu client kansiossa `src/infrastructure/persistence/generated/` (ei gitissä).
- Migraatio `kirjautuminen`: taulut `users`, `login_attempts`, `refresh_tokens`.
- Infrastructure: Prisma-repositoriot, `PrismaUnitOfWork` (transaktio), `BcryptPasswordHasher`, `JwtTokenService`.
- API: `createApp`, `POST /api/auth/login`, refresh-eväste (httpOnly, SameSite=Strict, Path=/api/auth), virhekoodien statukset, zod vain kenttien olemassaoloon, hetket Helsingin ajassa.
- Testit: 98 läpi, 3 `todo` (001 A5 frontendissä, A11 ja H12 odottavat A107:ää).
- Lisätty `LoginResult`iin `refreshTokenExpiresAt` evästeen vanhenemista varten.
- Paketit: express, zod, bcrypt, jsonwebtoken, cookie-parser, @prisma/client, @prisma/adapter-pg, pg, date-fns, @date-fns/tz; kehitykseen prisma, tsx, supertest ja tyypit.

---

## 2026-12-23 — Speksin 001 Domain ja Application

- Kirjoitettiin Domain: `Result`, `RuleViolation`, `Clock`, `Email`, `Password`, `Role`, `User`, `LoginAttempts`, `RefreshToken` (vain luonti; loput speksissä 002) ja portit.
- Kirjoitettiin use caset `Login` ja `CreateSuperAdmin`.
- Testit: 75 läpi, 2 `todo` (A107). API-testi odottaa Infrastructurea.
- Päätetty: nimen tarkistus (003 O3) on `User.validateName`issa, jotta use case voi tarkistaa nimen ennen bcryptiä. Sähköpostin 254 merkin raja on muodon raja (RFC 5321), ei asetus.
- Havaittu: Prisma 7:stä alkaen client vaatii ajurisovittimen (`@prisma/adapter-pg` ja `pg`), joita Teknologiat-taulukko ei nimeä → kysymys A109.
- Havaittu: tuntemattomalle sähköpostille ei ajeta bcrypt-vertailua, joten vastaus on nopeampi kuin väärällä salasanalla. Vastausaika voi siis paljastaa käytössä olevat sähköpostit (J1). Kirjataan korjattavaksi.

---

## 2026-12-23 — Speksin 001 testit

- Kirjoitettiin Domain-testit `Email`, `Password` ja `LoginAttempts`, use case -testit `Login` ja `CreateSuperAdmin` sekä käsin kirjoitetut fake-toteutukset (`tests/application/fakes/`).
- Kirjoitettiin API-testi `spec001-kirjautuminen.test.ts` ja apumoduuli `testApp.ts`, joka kokoaa sovelluksen testikantaa vasten kiinteällä kellolla.
- Kaikki 6 testitiedostoa ovat punaisia, koska `src/` puuttuu (ja API-testiltä `supertest`, Express, Prisma ja PostgreSQL). Testeissä ei ole muita virheitä.
- Testit määräävät rajapinnat: `Result`/`RuleViolation`, `Email`, `Password`, `User.restore`, `LoginAttempts`, portit `UserRepository`, `LoginAttemptRepository`, `RefreshTokenRepository`, `UnitOfWork`, `PasswordHasher`, `TokenService`, `Clock`, `Settings`, `Logger` sekä `createApp`.
- Päätetty: viides väärä yritys palauttaa vielä `LOGIN_FAILED`, esto alkaa siitä (001 O3). `TOO_MANY_ATTEMPTS`-virheessä on `retryAfterSeconds`.
- Uudet kysymykset: A105 (Domain.md: sähköpostin muoto), A106–A108 (arkkitehtuuri.md: yritysten tallennus, komennon testikansio, tunnisteiden luonti).
- 001 A5 testataan frontendissä; A11 ja H12 ovat `it.todo` vastaukseen A107 asti.

---

## 2026-12-23 — Backendin pohja

- Node v22.23.4 asennettu; `.nvmrc` = 22. PostgreSQL asennetaan ennen API-testejä.
- Luotiin `server/package.json` (ES-moduulit, skriptit `typecheck`, `test`, `test:domain`), `tsconfig.json` (strict, NodeNext) ja `vitest.config.ts` (testitiedostot peräkkäin, A83).
- Asennettiin vain testaamiseen tarvittavat: `typescript`, `vitest`, `@types/node@22`. Muut Teknologiat-taulukon paketit lisätään, kun koodi tarvitsee niitä. `build`- ja `lint`-skriptit tulevat, kun `src/` ja `eslint.config.js` ovat olemassa.
- Testijärjestys sovittu: pohja → Email → Password → LoginAttempts → use caset → API-testi.

---

## 2026-12-23 — Kuvan kokoraja 15 MB

- A104: edetään 15 megatavulla. Päivitetty B2 ja sanasto (Domain.md), 006 O7, A13 ja H6, 007 H7, rajapinta.md, specs.md, asetukset.md (`IMAGE_MAX_BYTES=15728640`) ja README.md (`client_max_body_size 16m`).

## 2026-12-23 — Kuvan kokoraja

- Käyttäjä kysyi, muunnetaanko blogin kuva automaattisesti WebP:ksi: kyllä, B8 (WebP, enintään 1600 px, sijaintitiedot pois) ja B11 (nimi postauksen mukaan).
- Havaittu: 5 MB:n raja (B2, A7) koskee alkuperäistä tiedostoa, ja puhelimen kuvat ovat usein suurempia. Lisättiin kysymys A104 asetukset.md:hen, oletus 15 MB.

## 2026-12-23 — README

- Kirjoitettiin README.md: kuvaus, dokumentit, miten toimivuus todistetaan (automaattiset testit kolmella tasolla, frontendin testit, laatukomennot, käsin tehtävä hyväksymistestaus, Googlen työkalut ja tuotannon savutesti), käynnistys kehityksessä, komennot ja käyttöönotto tuotannossa (systemd, cron 03:00, varmuuskopiot, nginx ja tietoturvaotsikot).
- Komentojen nimet päätettiin: `npx prisma db seed`, `npm run create-superadmin`, `npm run reset-superadmin-password`, `npm run purge:ride-orders`.
- Korjattu ristiriita: sivuston kiinteät kuvat ovat kansiossa `web/public/sivusto/` (osoite `/sivusto/…`), koska `/kuvat/` on API:n ladatuille kuville (ui.md, arkkitehtuuri.md).
- Havaittu: nginxin oletusraja 1 MB hylkäisi 5 MB:n kuvan, joten `client_max_body_size 6m`. PostgreSQL:n `btree_gist` voi vaatia pääkäyttäjän.

## 2026-12-23 — Arkkitehtuuripäätökset

- docs/adr/ Pelihuoneen mallin mukaan (konteksti, vaihtoehdot, päätös, seuraukset, mitä ei ratkaise):
  - 0001 palvelinpiirto: React Routerin framework-tila; julkiset sivut palvelimella, hallinta selaimessa (A79).
  - 0002 tokenien säilytys: access-token muistissa, refresh-token httpOnly/Secure/SameSite=Strict-evästeessä polulla `/api/auth`; välilehtien lukitus (A25, A84). Secure-lippu `PUBLIC_SITE_URL`:n mukaan kuten asetukset.md.
  - 0003 salasanan tiivistys: SHA-256 frontissa, bcrypt backendissä (K3b, K4). Kirjattu myös heikkoudet: pituus vain frontissa, HTTPS pakollinen, suolaton SHA-256.
- Tietoturvaotsikot (CSP, HSTS) jätettiin README.md:n käyttöönotto-ohjeeseen.

## 2026-12-23 — Käyttöliittymä valmis

- A103: oletus, favicon on VOLA-logon tiesymboli. ui.md tilaan valmis.
- Käyttäjä kysyy asiakkaalta isommat kuvat myöhemmin; siihen asti käytetään kansion Kuvia/ kuvia.

## 2026-12-23 — Ulkoasu nykyisen sivuston pohjalta

- Vastaukset: A97 ei keltaista, pohjana nykyinen sivusto; A98 ylänavigaatioon VO-LA Vernerin logo; A99 kansion Kuvia/ kuvat etusivulle. A100–A102 oletuksella.
- Nykyisen sivuston tyylitiedostosta luettiin värit (`#071923`, `#0196CE`, `#0B4F71`, `#EAF8FC`, `#1A1A1A`, `#5F6B73`) ja fontit (Montserrat, Alata). Fontit ladataan omalta palvelimelta, ei Googlelta (suostumus, 010 O8). Valkoinen teksti siniselle jää alle AA-kontrastin pienessä tekstissä, joten linkit ovat tummemmalla sinisellä.
- Ylänavigaation tausta on `#101F28`, koska logossa on oma tumma tausta. Kuvat ovat noin 650 px leveitä, joten esittelykuva on tekstin vieressä eikä koko näytön taustana.
- Uusi kysymys A103: favicon. Nykyinen favicon on Mercedeksen tähti (tavaramerkki); oletus on VOLA-logon tiesymboli.
- arkkitehtuuri.md: `web/public/fonts/` ja `web/public/kuvat/` (myöhemmin `sivusto/`). Havainnot.md: merkintä ulkoasun linjauksen muutoksesta.

## 2026-12-23 — Käyttöliittymän luonnos

- Kirjoitettiin docs/ui.md Pelihuoneen mallin mukaan: julkisten ja hallintasivujen osoitteet (hallinta polussa `/hallinta`, kirjautuminen `/kirjaudu`, lomake `/tilaa-kyyti`), navigaatio, kielet ja aikamuodot, värit, logo ja favicon, saavutettavuus, tilat, sivukohtaiset vaatimukset ja sähköpostien sisältö.
- Päätettiin: osoitteiden sanat ovat suomeksi myös `/en`-polulla, jotta osoitetunnus on sama (P7, B12). Palveluiden järjestys muutetaan painikkeilla, ei raahaamalla. Sähköpostien tekstit ovat backendissä.
- Mercedeksen tähteä ei käytetä logona eikä faviconina (tavaramerkki); kysymys A98.
- Avoinna A97–A102: värit, logo ja favicon, kuvat, hallinnan kieli, aloitussivu ja kalenterinäkymä.

## 2026-12-23 — Asetukset valmiit

- A95 ja A96: oletukset. Vuoron lisätieto on enintään 500 merkkiä: uusi sääntö V10 Domain.md:hen, speksiin 005 H20 ja jäljitettävyys. Sähköpostit lähtevät osoitteesta noreply@taksimikkeli.com, ja tilaajan vastaus päätösviestiin menee osoitteeseen mikko@taksimikkeli.com.
- Käyttäjä tarkisti, että Mikko saa ilmoituksen uudesta kyytitilauksesta: kyllä, R7 lähettää sähköpostin kaikille SuperAdmineille heidän käyttäjätiliensä osoitteisiin. Viestissä ei ole tilaajan henkilötietoja (A40), ja tilaaja ei saa kuittausta sähköpostiin (A69).
- asetukset.md tilaan valmis, AGENTS.md päivitetty.

## 2026-12-23 — Asetusten luonnos

**Tehty**
- Kirjoitettiin [docs/asetukset.md](docs/asetukset.md) Pelihuoneen mallilla: miten asetukset kulkevat, ympäristömuuttujat aiheittain (kirjautuminen, käyttäjät ja vuorot, blogi ja kuvat, kyytitilaus, sähköposti, palvelin, frontend) oletuksineen, julkisuuksineen ja vahvistustiloineen sekä mitä ei ole asetuksina.
- [rajapinta.md](docs/rajapinta.md):n Settings-tyyppiin lisättiin `shiftInfoMaxLength`.
- Kysymykset A95–A96. [AGENTS.md](AGENTS.md) päivitetty, seuraava vapaa numero on A97.

**Päätökset (luonnoksessa)**
- Kaikki asetukset ovat ympäristömuuttujia, ja ne tarkistetaan käynnistyksessä. Koodissa ei ole oletusarvoja; oletukset ovat `.env.example`-tiedostossa ja testeissä.
- Poiston ajastus on palvelimen cron-rivi, ei sovelluksen asetus.
- Yrityksen tiedot rakenteisessa tiedossa ovat frontendin kiinteitä tekstejä, eivät asetuksia (010 O13).

---

## 2026-12-23 — Rajapinta

**Tehty**
- Kirjoitettiin [docs/rajapinta.md](docs/rajapinta.md) Pelihuoneen mallilla: yleiset säännöt, virhevastaus, sivutus, kuvalliset lomakkeet, kuvien osoitteet, reitit (oma tili, hallinta, julkinen sivusto), tyypit, pyynnöt ja vastaukset speksi kerrallaan, statuskoodit, virhekoodit sääntöineen ja kriteereineen sekä tiedot, joita API ei palauta.
- Kysymykset A92–A94 vastattu: kuva lähetetään samassa pyynnössä ja on valinnainen (A92), vanhat kyytitilaukset poistetaan kerran vuorokaudessa (A93; speksin 009 O11 korjattu tunnista vuorokauteen), autoon liitetyt muistiinpanot tulevat autolistan mukana (A94).
- [AGENTS.md](AGENTS.md) päivitetty, seuraava vapaa numero on A95.

**Päätökset**
- Julkinen sivusto käyttää omia reittejään `/api/site/...` ja parametria `lang`; hallinta käyttää resurssireittejä. Julkiset tekstit palautetaan muodossa `{ text, lang }`, jotta sivu tietää, milloin suomenkielinen teksti on korvannut puuttuvan englanninkielisen.
- 400 = jäsennysvirhe ennen use casea, 422 = sääntö hylkää arvon, 409 = muiden tietojen tai kohteen tila estää. Vanhentunut access-token antaa oman koodin `TOKEN_EXPIRED`, jotta frontend osaa uusia sen.
- Blogin julkinen vastaus sisältää valmiin `byline`-nimen (yritys tai kirjoittaja), joten piilotettu nimi ei koskaan lähde palvelimelta (B10).
- Kyytitilauksen lähettäjä ei saa vastauksessa tilauksen tunnistetta.

---

## 2026-12-23 — Arkkitehtuuri

**Tehty**
- Kirjoitettiin [docs/arkkitehtuuri.md](docs/arkkitehtuuri.md) Pelihuoneen mallilla: kerrokset kansioina (`domain`, `application`, `infrastructure`, `api`, lisäksi `cli`), säännöt kerroksittain, teknologiat, kansiorakenne, suunta, konventiot, kiellot, tietokannan turvaverkot, kyytitilauksen kulku, testit, frontend, hakukonenäkyvyys, ei-tavoitteet ja valmis. Kysymykset A79–A91 on vastattu.
- Asiakkaan vastauksesta A79 (hakukoneoptimointi edellä) uudet säännöt [Domain.md](docs/Domain.md):hen: B11 (kuvan nimi sivun osoitetunnuksesta), B12 (blogipostauksen osoite), B13 (postauksen kieli ja canonical); B8 laajennettiin (WebP, enimmäisleveys); `Slug` on oma VO. Speksit [006](docs/specs/006-blogi.md) (O10–O12, A18–A23, H16–H17) ja [007](docs/specs/007-palvelut.md) (A18–A19) päivitetty.
- [Havainnot.md](docs/Havainnot.md): hakukoneoptimointi ja Google Analytics tietosuojaselosteen kirjoittajalle.
- [AGENTS.md](AGENTS.md) päivitetty, seuraava vapaa numero on A92.

**Päätökset**
- Frontend on React Routerin framework-tilassa: julkiset sivut piirretään palvelimella (loader), hallintasivut selaimessa (clientLoader). Tuotannossa kaksi Node-prosessia nginxin takana (A79, A82).
- Kävijätilastot Google Analytics 4:llä vain suostumuksella. Asiakas ensin kielsi, sitten valitsi sen (A80); A87 jäi tarpeettomaksi.
- Oletukset hyväksyttiin: cron poistaa vanhat kyytitilaukset (A81), Linux-virtuaalipalvelin EU:ssa (A82), PostgreSQL-testikanta (A83), refresh-token httpOnly-evästeessä ja access-token muistissa (A84), `zod` API-kerroksessa (A85), `date-fns` ja `@date-fns/tz` (A86), kuvien nimet osoitetunnuksesta (A88), blogin osoitteet (A89), WebP ja 1600 px (A90), rakenteinen tieto yrityksestä (A91).
- Kerrosten suunnan valvovat ESLintin `no-restricted-imports` ja arkkitehtuuritesti. R6 ja J2 lasketaan tietokannasta sääntöinä, ei rate limit -paketilla.

**Seuraavaksi**
- rajapinta.md (ks. Seuraava askel ylhäällä).

---

## 2026-12-22 — Speksi 011 Muistiinpanot

**Tehty**
- Kirjoitettiin [docs/specs/011-muistiinpanot.md](docs/specs/011-muistiinpanot.md): 16 onnistuvaa tilannetta, 9 hylkäystä ja kysymykset A76–A78. Speksi on valmis, ja samalla kaikki speksit 001–011.
- [specs.md](docs/specs.md) ja [AGENTS.md](AGENTS.md) päivitetty. Seuraava vapaa numero on A79.

**Päätökset**
- Muistiinpano näkyy Muistiinpanot-sivulla, kalenterissa (vuoro ja päivä) ja autolistalla (auto).
- Asiakas: muistiinpanot säilyvät, kunnes ne poistetaan (A76). Muistiinpanot-sivulla 20 sivulla uusin ensin, rajaus autolla ja aikavälillä (A77). Liitokset ovat toisistaan riippumattomia (A78).

---

## 2026-12-22 — Speksi 010 Julkinen sivusto ja kieli

**Tehty**
- Kirjoitettiin [docs/specs/010-julkinen-sivusto-ja-kieli.md](docs/specs/010-julkinen-sivusto-ja-kieli.md): 19 onnistuvaa tilannetta, 5 hylkäystä ja kysymykset A72–A75. Speksi on valmis.
- [specs.md](docs/specs.md) ja [AGENTS.md](AGENTS.md) päivitetty. Seuraava vapaa numero on A76.

**Päätökset**
- Kieli on osoitteessa: suomi ilman etuliitettä, englanti `/en`-etuliitteellä. Ensimmäisellä käynnillä kieli on suomi.
- Evästeruutu: Hyväksy tilastot tai Vain välttämättömät, valinta muistetaan 12 kuukautta.
- Asiakas: kalusto on etusivun osio (A72). Kuljettajan esittely, Usein kysyttyä ja yhteystiedot ovat kiinteitä tekstejä (A73). Ohjelmoija kääntää kiinteät tekstit, ja asiakas tarkistaa (A74). Kirjautumislinkki "Henkilökunta" on alatunnisteessa (A75).

---

## 2026-12-22 — Speksi 009 Kyytitilaus

**Tehty**
- Kirjoitettiin [docs/specs/009-kyytitilaus.md](docs/specs/009-kyytitilaus.md): 15 onnistuvaa tilannetta, 18 hylkäystä ja kysymykset A68–A71. Speksi on valmis.
- [Domain.md](docs/Domain.md): R2 muutettu, uusi sääntö R15. [specs.md](docs/specs.md) ja [AGENTS.md](AGENTS.md) päivitetty. Seuraava vapaa numero on A72.

**Päätökset**
- Kyyti tilataan lomakkeella vähintään 2 tuntia ja enintään 3 kuukautta etukäteen (A68, R2).
- Tilaajalle ei lähetetä erillistä kuittausta; ensimmäinen sähköposti on päätös (A69).
- Tilausta, jonka noutoaika on mennyt, ei voi hyväksyä, mutta sen voi hylätä (A70, R15).
- Kenttien pituudet: nimi 1–100, puhelin 5–20, osoitteet 1–200 ja lisätiedot enintään 1000 merkkiä (A71).

---

## 2026-12-22 — Speksi 008 valmis

**Tehty**
- [Speksi 008](docs/specs/008-ilmoitukset.md): kysymykset A66–A67 vastauksineen, O4 vahvistettu, uusi O9, A1 tarkennettu. Speksi on valmis.
- [Domain.md](docs/Domain.md) (I4), [specs.md](docs/specs.md) ja [AGENTS.md](AGENTS.md) päivitetty. Seuraava vapaa numero on A68.

**Päätökset**
- Asiakas: etusivulla näkyy enintään 5 ilmoitusta (A66).
- Asiakas: ilmoituksessa ei näy kävijälle päivämäärää (A67).

---

## 2026-12-21 — Nykyinen sivusto lähteeksi

**Tehty**
- Luettiin asiakkaan nykyinen sivusto https://taksimikkeli.com/ ja kirjattiin sen sisältö tiedostoon [docs/Nykyinen-sivusto.md](docs/Nykyinen-sivusto.md): osiot, kuusi palvelua, yhteystiedot, UKK:n aiheet ja erot nykyisiin dokumentteihin.
- Kysymykset A56–A61 ja tarkennukset A62–A65, kaikkiin vastattu.
- Vastaukset vietiin dokumentteihin: [Domain.md](docs/Domain.md) (autonumero `Vehicle.TaxiNumber`, C2 ja C3 laajennettu, uusi C7, näkymä Kalusto sivustolla), [speksi 004](docs/specs/004-autot.md) (O1, O5, A1–A3, A7, A8, uusi A10, H11–H12), [speksi 007](docs/specs/007-palvelut.md) (O9, O12, A17), [Havainnot.md](docs/Havainnot.md), [specs.md](docs/specs.md) ja [AGENTS.md](AGENTS.md) (lukujärjestys, seuraava vapaa numero A66).

**Päätökset**
- Uuteen sivustoon otetaan nykyisen sivun sisältö, ei ulkoasua eikä koodia.
- Asiakas: seed luo nykyisen sivun kuusi palvelua (A56). Tämä korvaa vastauksen A52.
- Asiakas: Kela-kyydin tekstiin lisätään Kelan tilausnumero 0800 415 700 ja autonumero 12944. Autonumero näkyy aina kaluston korteissa (A57).
- Asiakas: etusivulla on kuljettajan (yrittäjän) esittely (A58) ja Usein kysyttyä -osio (A59). Sivustolle tulee evästeruutu (A60).
- Puhelintilaus pysyy pääkanavana lomakkeen rinnalla (A61, oletus).
- Asiakas: lentokenttä- ja sote-kyydit jäävät pois alkutilanteesta (A62).
- Asiakas: jokaisella autolla on oma autonumero, jota SuperAdmin voi muokata. Caddyn numero ei ole vielä tiedossa, joten seedissä on paikkamerkki (A63).
- Kaluston kortissa näkyvät nimi, paikkamäärä ja autonumero, ei rekisterinumeroa eikä tilaa (A64, oletus).
- Evästeruutu: välttämättömät aina päällä, kävijätilastot vain suostumuksella, ei markkinointia (A65, oletus).

**Avoinna**
- Caddyn autonumero: SuperAdmin korjaa sen sovelluksessa, kun numero on tiedossa.

---

## 2026-12-18 — Speksin 007 vastaukset

**Tehty**
- [Speksi 007](docs/specs/007-palvelut.md): vastaukset A53–A54, oletukset O11–O12, muutetut A1 ja A17. Speksi on valmis.
- [Domain.md](docs/Domain.md): P6 tarkennettu. Samat tiedot [Havainnot.md](docs/Havainnot.md):hen.

**Päätökset**
- Asiakas: palveluiden linkit ovat navigaatiossa Palvelut-valikon alla (A53).
- Asiakas: Kela- ja sote-kyydit tilataan aina tilauskeskuksen kautta, ei sivuston lomakkeella (A54).

---

## 2026-12-18 — Kyytitilauksen käsittelee SuperAdmin

**Tehty**
- [Domain.md](docs/Domain.md): muutetut R7, R8 ja R11–R13, uusi sääntö R14 ja kysymys A55.
- Samat muutokset tiedostoihin [Havainnot.md](docs/Havainnot.md), [specs.md](docs/specs.md), [speksi 005](docs/specs/005-vuorokalenteri.md) ja [AGENTS.md](AGENTS.md).

**Päätökset**
- Asiakas: kyytitilauksen ilmoitus lähtee vain SuperAdmineille, ei vuorossa olevalle kuljettajalle. Korvaa vastaukset A38 ja A39.
- Asiakas: vain SuperAdmin näkee, hyväksyy ja hylkää tilaukset. Tilaaja saa sähköpostin kummastakin päätöksestä.
- Asiakas: SuperAdmin voi lisätä sähköpostiin oman viestin (R14). Enimmäispituus 1000 merkkiä on oletus.
- Asiakas: SuperAdmin kertoo hyväksytystä kyydistä kuljettajalle itse, järjestelmä ei välitä tietoa (A55).

---

## 2026-12-18 — Speksi 008 Ilmoitukset ja palveluiden omat sivut

**Tehty**
- Kirjoitettiin [docs/specs/008-ilmoitukset.md](docs/specs/008-ilmoitukset.md): 11 onnistuvaa tilannetta ja 8 hylkäystä.
- [Domain.md](docs/Domain.md): uudet säännöt P6–P8. [Speksi 007](docs/specs/007-palvelut.md): A13–A17 ja kysymykset A53–A54.

**Päätökset**
- Asiakas: palvelut ovat alussa lentokenttä-, Kela- ja sote-kyydit (A52). Jokainen palvelu saa oman sivun, navigaatiolinkin ja H1-otsikon.
- Alkupalvelut luodaan piilotettuina, jotta luonnostekstit eivät päädy sivustolle tarkistamatta.
- Palvelun osoite ei muutu, vaikka otsikkoa muokataan (P7).

**Muistettavaa**
- Hakukonenäkyvyys vaatii päätöksen siitä, tuleeko julkisen sivuston HTML valmiina palvelimelta (arkkitehtuuri.md, adr/).

---

## 2026-12-18 — Speksi 007 Palvelut ja blogin nimi

**Tehty**
- Kirjoitettiin [docs/specs/007-palvelut.md](docs/specs/007-palvelut.md): 12 onnistuvaa tilannetta, 10 hylkäystä ja kysymys A52.
- [Domain.md](docs/Domain.md): uudet säännöt B8–B10, muutetut B6 ja P5. [Speksi 006](docs/specs/006-blogi.md): A14–A17 ja H13–H15.

**Päätökset**
- Asiakas: kuvista poistetaan piilotiedot (A50), ja kuvalle voi antaa kuvaustekstin (A51).
- Asiakas: postausta ei tarvitse julkaista omalla nimellä. Tulkinta: oletuksena näkyy yrityksen nimi, ja kirjoittaja voi valita oman nimensä (B10).

**Muistettavaa**
- Kuvien käsittely (B8) tarvitsee npm-paketin. Se valitaan arkkitehtuuri.md:ssä.
- Yrityksen näytettävä nimi on asetus (asetukset.md).

---

## 2026-12-18 — Speksi 006 Blogi

**Tehty**
- Kirjoitettiin [docs/specs/006-blogi.md](docs/specs/006-blogi.md): 13 onnistuvaa tilannetta, 12 hylkäystä ja kysymykset A50–A51.
- Vietiin vastaukset A48–A49 [speksiin 005](docs/specs/005-vuorokalenteri.md).

**Päätökset**
- Asiakas: ei toistuvia vuoroja eikä viikon kopiointia (A48), eikä työtuntien laskentaa (A49).
- Jos kuvan tallennus epäonnistuu, postausta ei julkaista ilman kuvaa.

---

## 2026-12-18 — Speksi 005 Vuorokalenteri

**Tehty**
- Kirjoitettiin [docs/specs/005-vuorokalenteri.md](docs/specs/005-vuorokalenteri.md): 15 onnistuvaa tilannetta, 19 hylkäystä ja kysymykset A48–A49.
- Vietiin vastaukset A42–A47 [Domain.md](docs/Domain.md):hen (C3, C5, R8, R11, R12) ja [speksiin 004](docs/specs/004-autot.md).

**Päätökset**
- Asiakas: tilaajan sähköposti on pakollinen (A42), hyväksyntä vaatii kirjautumisen (A43), ja kyydin voi myös hylätä (A44). Tila Hylätty korvaa tilan Käsitelty.
- Asiakas: poistetun auton rekisterinumeron voi käyttää uudelleen (A45), eikä autoa voi poistaa vuoron ollessa kesken (A46).
- Vuorojen ajat ovat minuutin tarkkuudella, ja kuluva minuutti kelpaa (V9). Näin kuljettajan voi vaihtaa kesken päivän ilman taukoa.

---

## 2026-12-18 — Kyydin hyväksyntä ja speksi 004 Autot

**Tehty**
- Kirjoitettiin [docs/specs/004-autot.md](docs/specs/004-autot.md): 9 onnistuvaa tilannetta, 10 hylkäystä ja kysymykset A45–A47.
- [Domain.md](docs/Domain.md): vastaukset A38–A41, uudet säännöt R11–R13, muutetut R1, R5, R7, R8 ja R10 sekä kysymykset A42–A44.

**Päätökset**
- Asiakas: sähköposti lähtee tilauksen saapuessa vuorossa olevalle, tai SuperAdmineille, jos kukaan ei ole vuorossa (A38, A39). Viestissä ovat myös laite ja IP-osoite (A40).
- Asiakas: kuljettaja hyväksyy kyydin, ja tilaajalle lähtee siitä sähköposti (A41). Lomakkeelle lisättiin tilaajan sähköposti.
- Vain ensimmäinen hyväksyntä onnistuu (R11), ja vahvistus lähtee lomakkeen kielellä (R12).

---

## 2026-12-18 — SuperAdminin sähköposti, kyytitilauksen vastaanottaja ja specs.md

**Tehty**
- [Domain.md](docs/Domain.md): uusi sääntö K13, muutetut J2 ja R7 sekä kysymykset A38–A41.
- [Speksi 003](docs/specs/003-kayttajien-hallinta.md): O9, A13, H17 ja H21–H23.
- [specs.md](docs/specs.md): komentorivi seedin tilalle, uudet säännöt ja speksi 011 Muistiinpanot.

**Päätökset**
- Asiakas: SuperAdmin voi vaihtaa oman sähköpostinsa. Vaihto vaatii nykyisen salasanan (K13).
- Asiakas: kyytitilauksen sähköposti menee vuorossa olevalle kuljettajalle eikä enää SuperAdminille (R7). Saapumishetki ja varavastaanottaja ovat oletuksia (A38, A39).

---

## 2026-12-18 — Speksit 002 ja 003 vastausten mukaan

**Tehty**
- [Speksi 002](docs/specs/002-tokenit-ja-uloskirjautuminen.md): rooli `Driver` on nyt `Admin`, ja kuljettajasta puhutaan työntekijänä.
- [Speksi 003](docs/specs/003-kayttajien-hallinta.md): samat nimet, uudet oletukset O8–O11, kriteerit A10–A12 ja hylkäykset H16–H20. Muutettiin kriteerejä A2, A8, H1, H10, H12 ja H13.

**Päätökset**
- SuperAdminin omaa nimeä ja sähköpostia ei voi muokata sovelluksessa (O9).
- Sähköpostin muutos ei katkaise työntekijän istuntoja (O10).
- Viides väärä nykyinen salasana estää sekä salasanan vaihdon että kirjautumisen 15 minuutiksi, mutta avoimet istunnot säilyvät (O11).

---

## 2026-12-18 — Speksi 001: SuperAdmin komentoriviltä

**Tehty**
- Päivitettiin [docs/specs/001-kirjautuminen.md](docs/specs/001-kirjautuminen.md): seedin tilalla on komento (O8, O10, O11, A2, A6, A10, A11, H11, H12) ja uudet hylkäykset H13 ja H14.
- Tarkennettiin sääntöjä M1 ja M4 ([Domain.md](docs/Domain.md)).

**Päätökset**
- Asiakas: muistiinpano on enintään 2500 merkkiä, ja se näkyy vain kirjautuneille hallintasivuilla. Tekstilaatikko on valmiiksi iso ([Havainnot.md](docs/Havainnot.md), viedään tiedostoon ui.md).
- Asiakas vahvisti, että kesken olevasta vuorosta voi muuttaa vain päättymisaikaa (V9).
- Komento kysyy salasanan, jottei se jää komentohistoriaan. Se ei muuta olemassa olevaa käyttäjää eikä rajaa SuperAdminien määrää.

---

## 2026-12-18 — Domain.md: SuperAdminit, roolin nimi ja muistiinpanot

**Tehty**
- Verrattiin dokumentteja asiakkaan kuvaukseen. Kahden SuperAdminin luonti oli ristiriidassa speksin 001 kanssa, ja muistiinpanot puuttuivat.
- Päivitettiin [docs/Domain.md](docs/Domain.md): uusi entiteetti `Note`, säännöt M1–M7 ja K12, muutetut säännöt K5, K7, K8, K9, J2, V4 ja V9 sekä vastaukset A31–A37.

**Päätökset**
- SuperAdminit luodaan komentoriviltä (A31), eikä heitä voi poistaa sovelluksessa (A32). Autojen alkutilanne tulee edelleen seedistä.
- Rooli `Driver` on nyt `Admin` (A33). Kuljettaja tarkoittaa vuoron ajajaa, joka voi olla myös SuperAdmin (A36).
- Muistiinpano voi liittyä autoon, vuoroon, päivään tai ei mihinkään (A35), ja kaikki kirjautuneet näkevät sen (A34).
- Kesken olevasta vuorosta voi muuttaa vain päättymisaikaa (A37).
- A28–A30: ei vastausta, joten edettiin oletuksilla.
- Vuoron kenttä Muistiinpano on nyt Lisätieto, jottei se sekoitu uuteen käsitteeseen.

---

## 2026-12-17 — Speksi 003 Käyttäjien hallinta

**Tehty**
- Kirjoitettiin [docs/specs/003-kayttajien-hallinta.md](docs/specs/003-kayttajien-hallinta.md): 9 onnistuvaa tilannetta, 15 hylkäystä ja kysymykset A28–A30.
- Muutettiin sääntöä J7 ([Domain.md](docs/Domain.md)) ja speksin 002 kriteerejä H7 ja H10. Lisättiin speksiin 002 kriteeri A10 (kaksi välilehteä).

**Päätökset**
- A25–A27: Vastaus-sarake oli tyhjä, joten edettiin oletuksilla. Frontti uusii tokenin kerran kerrallaan (A25), julkinen ja kirjautunut puoli ovat samaa React-sovellusta (A26), ja vain korvatun tokenin uudelleenkäyttö mitätöi kaikki istunnot (A27).

**Seuraavaksi**
- Vastaukset A28–A30, sitten speksi 004.

---

## 2026-12-17 — Speksit 001 Kirjautuminen ja 002 Tokenit

**Tehty**
- Kirjoitettiin [docs/specs/001-kirjautuminen.md](docs/specs/001-kirjautuminen.md): 11 onnistuvaa tilannetta, 12 hylkäystä ja kysymykset A22–A24 vastauksineen.
- Kirjoitettiin [docs/specs/002-tokenit-ja-uloskirjautuminen.md](docs/specs/002-tokenit-ja-uloskirjautuminen.md): 9 onnistuvaa tilannetta, 11 hylkäystä ja kysymykset A25 ja A27.
- Lisättiin Domain.md:hen säännöt J10 (A23) ja K11 (A24).
- Kirjattiin asiakkaan tarkennus: frontend on myös tavallinen verkkosivusto, jolla näkyvät palvelut ja blogi (Havainnot.md, speksi 010). Siitä syntyi kysymys A26.
- Lisättiin sääntö K10 speksin 001 pääsääntöihin ([specs.md](docs/specs.md)), koska poistetun käyttäjän kirjautuminen hylätään jo täällä.

**Päätökset**
- Asiakas: 15 min esto viiden väärän yrityksen jälkeen (A22), uusi salasana poistaa eston (A23), ja SuperAdminin unohtunut salasana vaihdetaan skriptillä (A24).
- Esto (J2) koskee myös tuntematonta sähköpostia, jottei se paljasta käytössä olevia sähköposteja.
- Salasanan pituus tarkistetaan vain salasanaa asetettaessa, ei kirjautuessa.
- Seedin uusi ajo ei muuta olemassa olevaa SuperAdminia.

**Seuraavaksi**
- Vastaukset A25–A27, sitten speksi 003.

---

## 2026-12-14 — .gitignore ja .editorconfig

**Tehty**
- Käytiin läpi dokumenttien roolit (Tilaus, Havainnot, Domain, specs, arkkitehtuuri, asetukset, rajapinta, ui, AGENTS, versiohallinta, adr, README, LOKI).
- Luotiin [.gitignore](.gitignore).
- Luotiin [.editorconfig](.editorconfig): UTF-8, LF-rivinvaihdot, 2 välilyönnin sisennys, rivin lopun välilyönnit pois (paitsi Markdown), tiedoston loppuun rivinvaihto.

**Päätökset**
- Salaisuudet (tietokannan tunnukset `DATABASE_URL`:ssa, JWT-salaisuudet, SMTP, seedin SuperAdmin-salasana) ovat vain `.env`-tiedostossa, joka ei mene gitiin. Gitiin menee `.env.example`, jossa on vain avainten nimet.
- Prisman `migrations/` viedään gitiin; generoitu client ja ladatut kuvat (`uploads/`) eivät.
- `*.sql` ei ole ignoressa, koska Prisman migraatiot ovat `.sql`-tiedostoja.


**Seuraavaksi**
- Speksi 001-kirjautuminen.md (ks. Seuraava askel ylhäällä).

---

## 2026-12-12 — Suunnittelun aloitus

**Tehty**
- Siirrettiin `Tilaus.md` kansioon `docs/`. Sisältöä ei muutettu.
- Luotiin [docs/Havainnot.md](docs/Havainnot.md): tilauksen sanojen tarkennukset (jwb = JWT, työnantaja = SuperAdmin), havainnot ja kysymykset A1–A13 asiakkaan vastauksineen sekä asiakkaan lisäykset (salasanan tiivistys frontissa, ilmoitukset, palvelut).
- Luotiin [docs/Domain.md](docs/Domain.md): sanasto, 8 entiteettiä (User, Vehicle, Shift, BlogPost, RideOrder, ServiceOffering, Announcement, RefreshToken), säännöt K, J, C, V, B, R, P ja I, value objectit, johdetut näkymät ja kysymykset A14–A21 vastauksineen.
- Luotiin [docs/specs.md](docs/specs.md): 10 speksin hakemisto, riippuvuudet, rakennusjärjestys ja vahvistusta odottavat oletusarvot.
- Luotiin [AGENTS.md](AGENTS.md), [CLAUDE.md](CLAUDE.md) ja tämä loki.

**Päätökset**
- Työtapa on spec-pohjainen ja etenee tiedosto kerrallaan, mallina [../Pelihuone](../Pelihuone/).
- Kirjautuminen sähköpostilla ja salasanalla (A1). Salasanaa ei pakoteta vaihtamaan ensimmäisellä kerralla (A5), mutta sen voi vaihtaa itse, ja SuperAdmin voi asettaa uuden (A13).
- Salasana tiivistetään frontissa (SHA-256) ja backendissä vielä bcryptillä, jotta frontin tiiviste ei toimi salasanana vuodon jälkeen.
- Vuoro sidotaan autoon (A2), sen luo vain SuperAdmin (A3), eikä jälkikirjausta sallita (A17).
- Työntekijän poisto on pehmeä: blogaukset ja menneet vuorot säilyvät, ja tulevat vuorot poistetaan (A6, A10).
- Autoja hallitaan sovelluksessa, ja auton voi siirtää huoltoon (A16).
- Kyytitilauslomake (A8): tallennetaan IP-osoite (A11), vaaditaan suostumusruutu ja poistetaan 1 kk jälkeen (A14).
- Palvelut ja ilmoitukset kirjoitetaan suomeksi ja englanniksi (A19). Blogi kirjoitetaan vain sillä kielellä, jolla kirjoittaja sen syöttää (A21). Palveluun voi lisätä kuvan (A20).
- Nimeämiset: lomakkeen tilaus on `RideOrder` (ei sekoitu Tilaus.md:hen), palvelu on `ServiceOffering` (ei sekoitu Service-kerrokseen), ja autosäännöt ovat C1–C6 (ei sekoitu kysymyksiin A1–A21).

**Avoinna**
- [specs.md](docs/specs.md): oletusarvojen vahvistus (tokenien ajat, salasanan pituus, rajat), suostumusruudun ja tietosuojaselosteen teksti sekä kyytitilausilmoituksen vastaanottaja.
