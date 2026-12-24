# Arkkitehtuuri — Taksimikkeli

Lähteet: [Tilaus.md](Tilaus.md), [Havainnot.md](Havainnot.md), [Domain.md](Domain.md), [specs/](specs/), [rajapinta.md](rajapinta.md), [asetukset.md](asetukset.md), [ui.md](ui.md) ja [adr/](adr/). Malli: [../../Pelihuone/docs/arkkitehtuuri.md](../../Pelihuone/docs/arkkitehtuuri.md).

Tämä dokumentti kuvaa backendin (Node + Express + TypeScript, kansio `server/`) ja frontendin (React + TypeScript, kansio `web/`). Molemmat ovat samassa repossa, ja frontend puhuu vain API:n kanssa. Säännöt viitataan Domain.md:n tunnuksilla (K, J, V, M, C, B, R, P, I).

**Hakukoneoptimointi edellä (A79).** Julkiset sivut piirretään palvelimella valmiiksi HTML:ksi, joten hakukone näkee sisällön, otsikot ja kuvat ilman JavaScriptiä. Tämä ohjaa frontendin rakennetta (ks. [Hakukonenäkyvyys](#hakukonenäkyvyys-a79)).

**Tila: valmis.** Asiakas on vastannut kysymyksiin A79–A91 (tiedoston lopussa). Tunnus (esim. "A88") kertoo, mihin vastaukseen kohta perustuu. Päätökset A79 ja A84 sekä salasanan tiivistys on kirjattu ADR:iksi [0001](adr/0001-palvelinpiirto.md), [0002](adr/0002-tokenien-sailytys.md) ja [0003](adr/0003-salasanan-tiivistys.md).

## Osat

Yksi backend-paketti, jossa on neljä kerrosta kansioina, sekä niiden testit. Pelihuoneessa kerrokset olivat erillisiä projekteja, ja kääntäjä valvoi suunnan. Tässä suunnan valvovat ESLint-sääntö ja arkkitehtuuritesti (ks. Suunta).

| Kerros | Kansio | Saa tehdä |
|--------|--------|-----------|
| **Domain** | `server/src/domain/` | Käsitteet, arvot (value objectit) ja ne säännöt, joiden Paikka Domain.md:ssä on "Domain". Porttien rajapinnat: tallennus, kello, tiivistys, tokenit, kuvat ja sähköposti (mitä tarvitaan, ei miten). Ei importteja kerroksen ulkopuolelta eikä npm-paketeista. |
| **Application** | `server/src/application/` | Use caset: yhden tekemisen kulku ja säännöt, joiden Paikka on "Service". Johdetut näkymät (vuorokalenteri, autot nyt ajossa, etusivun ilmoitukset, kalusto, julkiset palvelut). Sääntövirhe on paluuarvo. Importtaa vain Domainia. |
| **Infrastructure** | `server/src/infrastructure/` | Porttien toteutukset: Prisma ja PostgreSQL, järjestelmän kello, bcrypt, JWT, kuvankäsittely ja levytallennus, SMTP ja asetusten luku ympäristömuuttujista. |
| **API** | `server/src/api/` | HTTP sisään ja ulos: reitit, pyyntöjen jäsennys, vastausten muoto, statuskoodit, access-tokenin tarkistus ja refresh-evästeen käsittely. Lisäksi kuvatiedostojen tarjoilu (`/kuvat/...`, A88). Ei sääntöjä. |

Lisäksi:

- `server/src/cli/` sisältää palvelimella ajettavat komennot: SuperAdminin luonti (K7), SuperAdminin salasanan vaihto (K11) ja vanhojen kyytitilausten poisto (R10, A81). Komennot kutsuvat samoja use caseja kuin API, joten säännöt ovat yhdessä paikassa.
- `server/src/main.ts` on composition root: se luo Infrastructuren toteutukset, antaa ne use caseille ja käynnistää Expressin.

### Säännöt kerroksittain

Jako noudattaa Domain.md:n Paikka-saraketta. Jos sääntö on kahdessa kerroksessa, Domain tarkistaa sen osan, joka tarvitsee vain olion omat tiedot, ja Application sen osan, joka tarvitsee muuta dataa tai oikeuden.

| Kerros | Säännöt |
|--------|---------|
| **Domain** | K2, K3b, J5 (voimassaolo), J6 ja J8 (tokenin tilasiirtymät), V1, V4 (kuljettaja ja auto annettu), V8, V9, M1, M2, M6 (ajat), C2, B1, B2 (tyyppi ja koko), B5, B9, B10 (näytettävä nimi), B11 (nimen muodostus), B12 (tunnuksen muodostus), B13, R1, R2, R8 ja R11 (tilasiirtymä ja ensimmäinen päätös), R9, R14, R15, P1, P5, P7 (tunnuksen muodostus), I1, I2, I4 (`isVisible(now)`) |
| **Application** | K1, K4 (kutsu), K5–K13, J1–J4, J5 (tiivistys), J6 (kilpailutilanne), J7, J9, J10, V2, V3, V4 (poistettu, huollossa), V5–V7, M3–M5, M6 (kirjoittaja), M7, C1, C3–C7, B3, B4, B5 (kirjoittaja), B6, B7 (kutsu), B10 (julkinen vastaus), B11 (vapaa numero), B12 (uniikkius), R3–R8, R10, R11 (oikeus), R12, R13, P2–P4, P6 (johdettu lista), P7 (uniikkius), I3, I4 (enintään 5), I5 |
| **Infrastructure** | K4 (bcrypt), J3 (JWT:n allekirjoitus), B2 (tyypin tunnistus tiedoston sisällöstä), B7 (tiedoston poisto levyltä), B8 (piilotietojen poisto, kääntö, WebP ja pienennys), B11 (tallennus nimellä), R7 ja R12 (sähköpostin lähetys) |
| **Vain UI** | K3 (salasanan pituus ennen tiivistystä), P6 (H1), P8 (sivun otsikko ja kuvaus) |

Tietokannan turvaverkot (Paikka "DB") ovat osiossa [Elinkaari ja kilpailutilanteet](#elinkaari-ja-kilpailutilanteet).

## Teknologiat

Ei muita paketteja kuin nämä. Uusi riippuvuus on pysähtymisen paikka ([AGENTS.md](../AGENTS.md)).

| Tarve | Valinta | Miksi juuri tämä |
|-------|---------|------------------|
| Alusta | Node LTS kiinnitettynä `.nvmrc`:llä, `npm`, TypeScript `strict`, ES-moduulit | Yksi versio koko repolle; agentti ei valitse. |
| Web | Express | Tilauksen tekniikka. |
| Tallennus | Prisma 7 + PostgreSQL, ajurisovitin `@prisma/adapter-pg` ja `pg` (A109), migraatiot `prisma migrate` | Tilauksen tekniikka. Prisman skeema ei osaa exclusion constraintia (V2, V3), joten se kirjoitetaan migraatioon käsin SQL:nä (ks. Elinkaari). |
| Pyyntöjen jäsennys | `zod` vain API-kerroksessa (A85) | Tarkistaa, että pyynnön kentät ovat olemassa ja oikeaa tyyppiä. Säännöt (pituudet, muodot) ovat silti Domainissa. |
| Salasana | `bcrypt` (K4) | Domain.md päättää bcryptin. |
| Tokenit | `jsonwebtoken` (access-token, J3); refresh-token on satunnainen merkkijono (`node:crypto`), joka tallennetaan SHA-256-tiivisteenä (J5) | Refresh-token ei ole JWT, koska se tarkistetaan aina tietokannasta. |
| Evästeet | `cookie-parser` | Refresh-token kulkee httpOnly-evästeessä (A84). |
| Kuvat | `multer` (vastaanotto muistiin), `sharp` (piilotietojen poisto, kääntö oikein päin, WebP-muunnos ja pienennys: B2, B8, A90) | Tyyppi tunnistetaan tiedoston ensimmäisistä tavuista ennen `sharp`ia, joten muut muodot (esim. SVG) eivät päädy sen käsiteltäviksi, eikä erillistä tunnistuskirjastoa tarvita. Tiedosto nimetään sivun osoitetunnuksen mukaan (A88). |
| Sähköposti | `nodemailer` (SMTP) | R7 ja R12. Kehitystilassa viesti kirjoitetaan konsoliin ([asetukset.md](asetukset.md)). |
| Aika | Hetket tallennetaan UTC:nä (`timestamptz`), ja päivät ja kellonajat tulkitaan aikavyöhykkeellä Europe/Helsinki. Apuna `date-fns` ja `@date-fns/tz` (A86). | Kalenterin päivä, muistiinpanon päivä (M2) ja kesäaika lasketaan oikein. |
| Asetukset | Ympäristömuuttujat `.env`-tiedostosta (`node --env-file`), luetaan yhdessä paikassa (`infrastructure/settings/`) | Ei `dotenv`-pakettia, koska Node osaa tämän itse. Salaisuudet vain `.env`:ssä ([.gitignore](../.gitignore)). |
| Lokitus | `console` ohuen `Logger`-portin takana | Ei Winstonia eikä Pinoa. Lokiin ei salasanaa, tiivistettä, tokenia, IP-osoitetta eikä tilaajan tietoja. |
| Testit | `vitest` ja `supertest` (API-testit) | Sama testityökalu backendissä ja frontendissä. Ei mock-kirjastoa: fake-toteutukset kirjoitetaan käsin. |
| Laatu | ESLint (`typescript-eslint`) ja Prettier | `no-restricted-imports` valvoo kerrosten suunnan, `no-explicit-any` kieltää `any`:n. |
| Kehitys | `tsx` (ajo ilman käännöstä), `prisma` (CLI) | Kehitysriippuvuuksina. |

Tuotannossa ajetaan kaksi Node-prosessia saman nginxin takana (A82): API (`server/`) ja frontendin palvelinpiirto (`web/`). nginx ohjaa osoitteet `/api` ja `/kuvat` API:lle ja kaiken muun frontendille. Selaimen kannalta sivu ja API ovat samassa osoitteessa, joten CORS-pakettia ei tarvita ja refresh-eväste toimii. Kehityksessä Viten välityspalvelin ohjaa `/api`- ja `/kuvat`-pyynnöt Expressille.

## Kansiorakenne

```
.nvmrc  .editorconfig  .gitignore  AGENTS.md  CLAUDE.md  LOKI.md  README.md
docs/            specs/  adr/
uploads/         (ladatut kuvat, ei gitissä)
server/
  package.json  tsconfig.json  vitest.config.ts  eslint.config.js  .env.example
  prisma/
    schema.prisma
    migrations/   (gitissä; exclusion constraintit käsin kirjoitettuna SQL:nä)
  src/
    domain/
      shared/       Result.ts  RuleViolation.ts  Clock.ts  TimeRange.ts  LocalizedText.ts  Email.ts  Slug.ts
                    Language.ts  text.ts (tekstikentän pituus)
      users/        User.ts  Role.ts  Password.ts
      auth/         RefreshToken.ts  LoginAttempts.ts
      vehicles/     Vehicle.ts  VehicleStatus.ts
      shifts/       Shift.ts
      notes/        Note.ts
      blog/         BlogPost.ts  Image.ts
      rideOrders/   RideOrder.ts  RideOrderStatus.ts
      services/     ServiceOffering.ts
      announcements/ Announcement.ts
      ports/        UserRepository.ts  RefreshTokenRepository.ts  VehicleRepository.ts  ShiftRepository.ts
                    NoteRepository.ts  BlogPostRepository.ts  RideOrderRepository.ts  ServiceOfferingRepository.ts
                    AnnouncementRepository.ts  UnitOfWork.ts  PasswordHasher.ts  TokenService.ts
                    ImageStore.ts  EmailSender.ts  Settings.ts  Logger.ts  LocalTime.ts (A110)
    application/
      shared/       CurrentUser.ts  Page.ts  images.ts (kuvan tallennus ja siivous)
      auth/         Login.ts  RefreshSession.ts  Logout.ts  GetCurrentUser.ts
      users/        CreateEmployee.ts  UpdateEmployee.ts  DeleteEmployee.ts  SetEmployeePassword.ts
                    ChangeOwnPassword.ts  ChangeOwnEmail.ts  ListUsers.ts  CreateSuperAdmin.ts  ResetSuperAdminPassword.ts
      vehicles/     CreateVehicle.ts  UpdateVehicle.ts  DeleteVehicle.ts  SetVehicleStatus.ts  ListVehicles.ts
                    SeedVehicles.ts
      shifts/       CreateShift.ts  UpdateShift.ts  DeleteShift.ts  GetCalendar.ts  GetVehiclesOnDuty.ts
      notes/        CreateNote.ts  UpdateNote.ts  DeleteNote.ts  ListNotes.ts
      blog/         PublishPost.ts  EditPost.ts  DeletePost.ts  ListPosts.ts  ListPublicPosts.ts  GetPost.ts
      rideOrders/   SubmitRideOrder.ts  AcceptRideOrder.ts  RejectRideOrder.ts  ListRideOrders.ts
                    GetRideOrder.ts  GetRideOrderOptions.ts  PurgeOldRideOrders.ts
      services/     CreateService.ts  UpdateService.ts  DeleteService.ts  ListServices.ts  GetServiceBySlug.ts
                    ListPublicServices.ts  ReorderServices.ts  SeedServices.ts
      announcements/ CreateAnnouncement.ts  UpdateAnnouncement.ts  DeleteAnnouncement.ts  ListAnnouncements.ts
      site/         GetFrontPage.ts  GetFleet.ts  GetPublicSettings.ts  GetSitemap.ts
    infrastructure/
      persistence/  prismaClient.ts  PrismaUnitOfWork.ts  repositories/
      time/         SystemClock.ts  ZonedLocalTime.ts  (A110)
      security/     BcryptPasswordHasher.ts  JwtTokenService.ts
      images/       SharpDiskImageStore.ts
      email/        SmtpEmailSender.ts  ConsoleEmailSender.ts  templates/renderEmail.ts
      settings/     EnvSettings.ts
      logging/      ConsoleLogger.ts
    api/
      app.ts        (Express-sovelluksen kokoaminen, ei käynnistystä)
      routes/       authRoutes.ts  userRoutes.ts  vehicleRoutes.ts  shiftRoutes.ts  noteRoutes.ts
                    blogRoutes.ts  rideOrderRoutes.ts  serviceRoutes.ts  announcementRoutes.ts  siteRoutes.ts
                    imageRoutes.ts (/kuvat, A88)
      contracts/    (zod-skeemat ja vastaustyypit reiteittäin, rajapinta.md:n kentät)
      middleware/   authenticate.ts  requireRole.ts  errorHandler.ts  clientInfo.ts (IP ja User-Agent, R5)
                    imageForm.ts (kuvallinen lomake)
      errors/       ruleViolationToHttp.ts  (virhekoodi → statuskoodi)
    cli/            createSuperAdmin.ts  resetSuperAdminPassword.ts  purgeRideOrders.ts
    main.ts
  tests/
    domain/         (yksi tiedosto per entiteetti tai arvo)
    application/    fakes/ (InMemory*Repository, FixedClock, RecordingEmailSender, FakeImageStore) + yksi tiedosto per use case
    infrastructure/ (sähköpostien pohjat ja tietokannan suojat, A113)
    cli/            (komennot, A107)
    api/            (yksi tiedosto per speksi: spec001-kirjautuminen.test.ts … spec011-muistiinpanot.test.ts)
web/                (React-frontend palvelinpiirrolla, ks. osio Frontend)
```

Alikansio on vain ryhmittely. Uusi kansio on pysähtymisen paikka.

## Suunta

Riippuvuudet osoittavat sisäänpäin:

- Domain ei importtaa mitään kerroksen ulkopuolelta: ei Prismaa, Expressiä, `node:crypto`a, `node:fs`ää eikä mitään npm-pakettia.
- Application importtaa vain Domainia.
- Infrastructure importtaa Domainia ja Applicationia, ei API:a.
- API importtaa Applicationia (use caset ja niiden komennot). Domainin tyyppejä se ei palauta vastauksissa.
- Vain `main.ts` ja `cli/` kokoavat kaiken yhteen.

```mermaid
flowchart LR
    API["api/<br/>reitit, zod, statuskoodit"] --> APP["application/<br/>use caset, Service-säännöt"]
    APP --> DOM["domain/<br/>käsitteet, Domain-säännöt, portit"]
    INF["infrastructure/<br/>Prisma, bcrypt, JWT, sharp, SMTP"] --> APP
    INF --> DOM
    MAIN["main.ts ja cli/<br/>composition root"] -.-> API
    MAIN -.-> INF
```

Valvonta: `eslint.config.js`:ssä on jokaiselle kerroskansiolle `no-restricted-imports`-sääntö, joka kieltää väärän suunnan importit ja Domainissa kaikki paketit. Lisäksi arkkitehtuuritesti lukee lähdetiedostojen importit (ks. Testit). `npm run lint` epäonnistuu, jos suunta rikkoutuu.

## Konventiot

- **Nimet:** `PascalCase` luokille, tyypeille ja enumeille; `camelCase` funktioille, muuttujille ja kentille; tiedoston nimi on sen pääasiallisen tyypin nimi (`Shift.ts`, `CreateShift.ts`). Yksi luokka tai use case per tiedosto. Rajapinnoissa ei ole `I`-etuliitettä (`ShiftRepository`, toteutus `PrismaShiftRepository`).
- **Kommentit:** jokaisella exportatulla luokalla, funktiolla ja tyypillä on JSDoc-kommentti (`/** ... */`) suomeksi, joka kertoo, mitä se tekee ja minkä säännön tai kriteerin se toteuttaa (`/** Toteuttaa säännön V9: vuoroa ei voi luoda menneisyyteen. */`). Rivikommentti (`//`) vain, kun rivi ei selitä itseään.
- **Kieli:** tunnisteet englanniksi Domain.md:n Koodissa-sarakkeesta. Virheviestit, kommentit, testien kuvaukset ja commit-viestit suomeksi asiakkaan sanoin.
- **Use case** on luokka `<Verbi><Kohde>` (`CreateShift`, `AcceptRideOrder`), jolla on yksi metodi `execute(command): Promise<Result<T>>`. Riippuvuudet (repositoriot, kello, asetukset) tulevat konstruktorissa. Komento on tavallinen TypeScript-tyyppi `<Verbi><Kohde>Command` ja sisältää kutsujan (`CurrentUser`), kun oikeus pitää tarkistaa.
- **Result:** `Result<T>` on `{ ok: true; value: T } | { ok: false; error: RuleViolation }`. `RuleViolation` sisältää `code` (rajapinta.md:n virhekoodi, esim. `VEHICLE_ALREADY_BOOKED`), `message` (suomeksi) ja valinnaisen `details`. Poikkeus heitetään vain, kun jokin on rikki (tietokanta ei vastaa), ei kun sääntö hylkää.
- **Arvot** (`Email`, `Password`, `TimeRange`, `LocalizedText`, `Slug`) ovat muuttumattomia luokkia, joilla on yksityinen konstruktori ja staattinen `create(...)`, joka palauttaa `Result`. Virheellistä arvoa ei voi luoda.
- **Entiteetit** ovat luokkia, joiden kentät ovat `private` tai `readonly`, ja muutokset tehdään metodeilla, jotka palauttavat `Result` (`shift.update(range, now)`, `rideOrder.accept(by, message, now)`). Tietokannasta luettu rivi muutetaan entiteetiksi staattisella `restore(...)`-metodilla, joka ei tarkista sääntöjä uudelleen.
- **Nyt-hetki ja asetukset** annetaan metodille parametrina (`now`, `limits`), ei luokan kenttänä. Use case saa nyt-hetken `Clock`-portilta kerran ja käyttää samaa arvoa koko kulun ajan.
- **Tilat** ovat merkkijonoliittoja (`type VehicleStatus = "InUse" | "InService"`), ei TypeScriptin `enum`ia. Laskettavia tiloja (ilmoitus voimassa, auto ajossa) ei tallenneta.
- **Portit** ovat Domainin `ports/`-kansiossa. Repositorion metodit kertovat tarpeen (`findOverlappingForVehicle(vehicleId, range)`), eivät kyselyä. Use case, joka kirjoittaa useaan tauluun tai jonka sääntö riippuu muista riveistä, ajaa työnsä `unitOfWork.run(async (repos) => { ... })`-kutsun sisällä. Kutsu on yksi tietokantatransaktio.
- **API:n vastaukset** ovat `api/contracts/`-kansion tyyppejä, ja reitti muuntaa use casen tuloksen niiksi. Entiteettiä ei palauteta sellaisenaan, jotta salasanan tiiviste, tokenin tiiviste tai piilotettu kirjoittajan nimi (B10) ei vuoda vahingossa.
- **Testien nimet** suomeksi muodossa `it("hylkää päällekkäisen vuoron samalle autolle")`, ja kuvauksen perässä on kommentti kriteeristä: `// spec 005 H3`. API-testit ovat samassa järjestyksessä kuin speksin kriteerit (A1, A2, …, H1, H2, …).
- **Muotoilu:** Prettier ja `.editorconfig` (2 välilyöntiä, LF, UTF-8). `npm run lint` ja `npm run format` ennen committia.

## Kiellot

1. Älä tarkista Service-sääntöjä (oikeudet K5, V5, C1, P2, I3, R8, R11; päällekkäisyys V2, V3; uniikkius K1, C3, P4) reitissä tai middlewaressa. Niiden Paikka on use case. `requireRole`-middleware saa estää kirjautumattoman, mutta use case tarkistaa oikeuden silti.
2. Älä tarkista arvojen muotoa tai pituutta (K2, K3b, C2, B1, M1, P1, I1, R1, R14) use casessa tai reitissä. Ne ovat arvon tai entiteetin `create`-metodissa. Zod tarkistaa vain, että kenttä on olemassa ja oikeaa tyyppiä.
3. Älä vie Prismaa, Expressiä tai `node:`-moduuleja Domainiin tai Applicationiin.
4. Älä anna reitin ohittaa use casea ja kutsua Prismaa suoraan. Myös luvut (listat, haut) kulkevat use casen kautta.
5. Älä käytä `new Date()`- tai `Date.now()`-kutsua Domainissa tai Applicationissa. Nyt-hetki tulee `Clock`-portista. Testissä kello on kiinteä ja siirrettävä.
6. Älä tallenna johdettuja tietoja: ilmoituksen voimassaoloa (I4), autoa ajossa, kalenteria tai vuoron kestoa. Ne lasketaan kyselyhetkellä (Domain.md, Johdetut näkymät).
7. Älä kirjoita asetusten lukuja koodiin: tokenien ajat (15 min, 7 pv), kirjautumisen esto (5 yritystä, 15 min), vuoron enimmäiskesto (24 h), kalenterin enimmäisväli (62 pv), kuvan koko (15 MB), kyytitilauksen rajat (2 h, 3 kk, 5 tunnissa, 1 kk säilytys), ilmoitusten määrä (5), sivukoot ja kenttien pituudet. Ne luetaan `Settings`-portista ([asetukset.md](asetukset.md)) ja annetaan säännöille parametrina.
8. Älä lue roolia access-tokenista. Token kertoo vain, kuka kutsuja on; käyttäjä ja rooli haetaan tietokannasta jokaisella suojatulla pyynnöllä (J4, K10).
9. Älä kirjaa lokiin tai palauta vastauksessa salasanaa, sen tiivistettä, tokenia, tokenin tiivistettä, toisten käyttäjien tietoja kirjautumattomalle, tilaajan henkilötietoja muille kuin SuperAdminille (R8) tai piilotettua kirjoittajan nimeä julkisessa vastauksessa (B10).
10. Älä tallenna käyttäjän tekstiä HTML:nä äläkä tulkitse sitä HTML:nä (B1, M1, P1, I1). Teksti tallennetaan ja palautetaan sellaisenaan.
11. Älä lähetä sähköpostia Domainista tai reitistä. Use case lähettää sen `EmailSender`-portin kautta vasta, kun transaktio on onnistunut. Epäonnistunut lähetys ei peru tallennusta (R7, R12).
12. Älä aja ajastimia (`setInterval`, `node-cron`) palvelinprosessissa. Vanhojen kyytitilausten poisto (R10) on komento `npm run purge:ride-orders`, jonka palvelimen cron ajaa kerran vuorokaudessa (A81). Kaikki muu vanheneminen (tokenit, kirjautumisen esto, ilmoitukset) lasketaan `now`-arvosta.
13. Älä luota selaimen ilmoittamaan IP-osoitteeseen tai aikaan. IP luetaan Expressin `req.ip`:stä (`trust proxy` asetetaan, kun palvelin on nginxin takana, A82), ja luontiajat asetetaan palvelimella (R5, B5, M6, I5).
14. Älä lisää npm-pakettia, jota Teknologiat-taulukko ei nimeä. Ei Axiosta, Lodashia, Momentia, `express-rate-limit`iä (R6 ja J2 ovat sääntöjä, ne lasketaan tietokannasta) eikä mock-kirjastoja.
15. Älä päätä auki olevia kysymyksiä itse. Oletuksilla edetään asetuksina; jos arvo puuttuu asetuksista kokonaan, pysähdy ja kysy.
16. Älä käytä `any`-tyyppiä äläkä `// @ts-ignore`-kommenttia.

## Elinkaari ja kilpailutilanteet

Node-prosessi on yksi, eikä riippuvuuksille tarvita DI-kirjastoa. `main.ts` luo kerran: Prisma-yhteyspoolin, kellon, asetukset, tiivistäjän, token-palvelun, kuvavaraston, sähköpostin lähettäjän ja repositoriot sekä niiden päälle use caset. Ne elävät koko prosessin ajan, koska niillä ei ole pyyntökohtaista tilaa. Pyyntökohtaista on vain `CurrentUser`, joka annetaan use caselle komennossa.

Testeissä use caset saavat muistissa pidetyt repositoriot ja kiinteän kellon. Ne luodaan jokaiselle testille uudelleen, jotta testit eivät jaa tilaa.

**Kilpailutilanteet.** Sääntö, joka riippuu muista riveistä, tarkistetaan ja tallennetaan samassa transaktiossa (`unitOfWork.run`). Tietokannassa on lisäksi turvaverkko, joka ei korvaa sääntöä vaan vartioi sitä. Jos turvaverkko hylkää tallennuksen, Infrastructure muuttaa tietokannan virheen samaksi `RuleViolation`iksi kuin tavallinen hylkäys.

| Sääntö | Tietokannan suoja |
|--------|-------------------|
| K1 | Uniikki indeksi sähköpostiin (tallennetaan pienillä kirjaimilla, koskee myös poistettuja, A15) |
| C3 | Osittaiset uniikki-indeksit rekisterinumeroon ja autonumeroon, joissa `deleted_at IS NULL` |
| V2 | `EXCLUDE USING gist (vehicle_id WITH =, tstzrange(starts_at, ends_at, '[)') WITH &&)` (vaatii `btree_gist`-laajennuksen) |
| V3 | Sama kuljettajalle (`driver_id`) |
| J2 | Kirjautumisyritysten laskuri varataan sähköpostin mukaan transaktion ajaksi (`pg_advisory_xact_lock`), koska tuntemattomalla sähköpostilla ei ole vielä riviä, jonka voisi lukita |
| J6 | Refresh-token päivitetään korvatuksi ehdolla "ei vielä korvattu eikä mitätöity"; jos päivitys ei osu riviin, uusinta hylätään |
| R6 | Tilaajan IP-osoite varataan transaktion ajaksi (`pg_advisory_xact_lock`), joten samanaikaiset tilaukset eivät ohita tuntirajaa |
| R11 | Kyytitilauksen rivi varataan päätöksen ajaksi (`FOR UPDATE`), joten toinen samanaikainen päätös näkee ensimmäisen |
| P4, P7 | Uniikki indeksi `lower(title_fi)`:hen ja `slug`iin |
| B11, B12 | Uniikit indeksit blogipostauksen `slug`iin ja kuvan tiedostonimeen. Lisäksi nimen valinta varataan transaktion ajaksi (`pg_advisory_xact_lock`), joten samanaikaiset samat otsikot saavat eri tunnukset. Auton kuvan nimi varataan samoin (C8) |
| M7 | Muistiinpanon vuoroviite `ON DELETE SET NULL` |

`'[)'` tarkoittaa, että vuoro, joka alkaa täsmälleen toisen päättyessä, ei ole päällekkäinen (V8).

## Kyytitilauksen kulku

Kyytitilaus on monimutkaisin kulku: julkinen, rajoitettu IP-osoitteella ja sähköposti lähtee tallennuksen jälkeen.

```mermaid
sequenceDiagram
    participant R as rideOrderRoutes
    participant U as SubmitRideOrder
    participant D as RideOrder, Email (Domain)
    participant P as Portit (repositoriot, Clock, Settings)
    participant E as EmailSender
    participant DB as PostgreSQL

    R->>R: zod: kentät olemassa; clientInfo: IP ja laite (R5)
    R->>U: execute(SubmitRideOrderCommand)
    U->>P: clock.now(), settings
    U->>D: RideOrder.create(…, now) (R1, R2, R9, K2)
    D-->>U: Result
    U->>P: unitOfWork.run: countRecentByIp (R6), autot (R3, C6)
    alt sääntö hylkää
        U-->>R: Result.fail(RuleViolation)
        R-->>R: ruleViolationToHttp → 422 / 429 + koodi
    else kaikki läpi
        U->>DB: INSERT (transaktio)
        U->>E: ilmoitus SuperAdmineille (R7), epäonnistuminen kirjataan lokiin
        U-->>R: Result.ok
        R-->>R: 201 (rajapinta.md:n kentät)
    end
```

## Testit

Kolme tasoa backendissä. Jokaisella säännöllä on testi tasolla, joka vastaa sen Paikkaa Domain.md:ssä. Jokaisella speksin kriteerillä (A ja H) on testi vähintään yhdellä tasolla, ja API-testit ajavat ne kaikki.

| Taso | Kansio | Mitä todistaa | Mitä ei saa olla |
|------|--------|---------------|------------------|
| **Domain-testit** | `server/tests/domain/` | Arvo ei synny virheellisenä (`TimeRange.create` loppu ennen alkua → hylkäys), entiteetin metodi hylkää (`shift.update` päättyneelle vuorolle → `RuleViolation`), laskettu tila (`announcement.isVisible(now)`). | Ei tietokantaa, ei fakeja, ei HTTP:tä. Vain `new`/`create` ja parametrina annettu `now`. |
| **Use case -testit** | `server/tests/application/` | Service-säännöt ja johdetut näkymät: oikeudet, päällekkäisyys, kirjautumisen esto, tokenien rotaatio, kyytitilauksen raja ja sähköpostit. Muistissa pidetyt repositoriot, `FixedClock`, `RecordingEmailSender`. | Ei Prismaa, ei PostgreSQL:ää, ei Expressiä. Fake on käsin kirjoitettu luokka, ei mock-kirjasto. |
| **API-testit** | `server/tests/api/` | Speksin kriteerit sellaisenaan HTTP:llä (`supertest` ja `app.ts`) oikeaa PostgreSQL-testikantaa vasten (A83): statuskoodi, virhekoodi ja vastauksen kentät ([rajapinta.md](rajapinta.md)). Yksi tiedosto per speksi. | Ei oikeaa SMTP:tä eikä oikeaa `uploads/`-kansiota (väliaikainen kansio). |

Pakolliset testit:

- **Jokaiselle säännölle** vähintään yksi hylkäys- ja yksi läpimenotesti. Speksin hylkäystaulukon Sääntö-sarake kertoo, mitä sääntöä rivi todistaa.
- **Jokaiselle [rajapinta.md](rajapinta.md):n statuskoodille ja virhekoodille** vähintään yksi API-testi.
- **Rinnakkaisuustestit** API-tasolla: kaksi samanaikaista pyyntöä samasta lähtötilasta tuottaa yhden onnistuneen. Kattaa päällekkäiset vuorot (V2, V3), refresh-tokenin samanaikaisen uusinnan (J6), kyytitilauksen kaksi päätöstä (R11) sekä uniikit sähköpostit, rekisterinumerot ja autonumerot (K1, C3).
- **Tietosuojatesti** API-tasolla: yhdenkään vastauksen runko ei sisällä salasanan tai tokenin tiivistettä, eikä julkinen vastaus sisällä IP-osoitetta, tilaajan tietoja tai piilotettua kirjoittajan nimeä (B10, R8). Lokiin ei päädy salasanan tiivistettä.
- **Kellotesti** Domain-tasolla: sama vuoro, kello siirretään alun yli, ja poisto hylätään (V9). Todistaa, ettei kelloa lueta koneesta. Samoin tokenin vanheneminen (J5) ja kyytitilauksen noutoaika (R2, R15).
- **Asetustesti** use case -tasolla: sama pyyntö onnistuu yhdellä asetusarvolla ja hylätään toisella ilman koodimuutosta (esim. vuoron enimmäiskesto, kielto 7).
- **Roolitesti** use case -tasolla: rooli ja poistotila luetaan tietokannasta, joten poistetun käyttäjän voimassa oleva access-token hylätään heti (K10, J4).
- **Arkkitehtuuritesti**: testi lukee `src/domain/`- ja `src/application/`-kansioiden tiedostot ja tarkistaa, ettei niissä ole kiellettyjä importteja (Prisma, Express, `node:`, infrastructure, api). Varmistaa saman kuin ESLint-sääntö, vaikka lint jäisi ajamatta.

Mitä ei testata: getterit, vastaustyyppien kenttien kopiointi erikseen (API-testi kattaa), Prisman toimivuus sinänsä ja SMTP-yhteys.

```
cd server
npm run build        →  virheetön, ei TypeScript-virheitä
npm run lint         →  0 virhettä
npm test             →  kaikki kolme tasoa läpi
npm run test:domain  →  läpi alle 2 sekunnissa, ei tietokantaa
npx vitest spec001   →  speksin 001 kriteerit järjestyksessä
```

## Frontend (React)

Frontend on yksi sovellus kansiossa `web/`. Sisältö (sivut, navigaatio, kielet, ulkoasu, tilat) kuvataan tiedostossa [ui.md](ui.md); tässä ovat rakenne, riippuvuudet, kiellot ja testit. Frontend ei sisällä liiketoimintasääntöjä: palvelin on aina viimeinen sana.

Frontend tehdään React Routerin framework-tilassa (A79). Se on Vite + React, mutta jokainen sivu voidaan piirtää palvelimella valmiiksi HTML:ksi ja jatkaa selaimessa tavallisena React-sovelluksena. Sivut ovat kahta lajia:

| Sivut | Piirto | Data |
|-------|--------|------|
| **Julkiset** (etusivu, palvelut, blogi, kyytitilaus, tietosuoja) | Palvelimella. Hakukone saa valmiin HTML:n: sisältö, H1, kuvat, otsikko, kuvaus ja kieliversiot. | Reitin `loader` hakee datan API:sta palvelimella ennen piirtoa. |
| **Hallinta** (kirjautuminen ja kaikki kirjautuneen sivut) | Selaimessa. Hakukone ei näe niitä (`noindex`, `robots.txt`). | Reitin `clientLoader` hakee datan selaimessa, koska access-token on vain selaimen muistissa (A84). |

### Teknologiat

| Tarve | Valinta | Miksi juuri tämä |
|-------|---------|------------------|
| Alusta | Vite + React + TypeScript (`strict`), React Router framework-tilassa ja palvelinpiirto päällä | Palvelinpiirto ilman tilauksen tekniikan vaihtoa (A79). Tuotannossa `react-router-serve` ajaa rakennetun sovelluksen. |
| Reititys | React Routerin reittitiedosto `app/routes.ts` | Kieli on osoitteessa (`/en`-etuliite, 010 O4), ja palveluilla ja blogipostauksilla on omat osoitteet (P6, A89). |
| Sivun otsikkotiedot | Reitin `meta`-funktio | Selaimen otsikko, kuvaus, `canonical`, `hreflang` ja `og:image` jokaiselle julkiselle sivulle loaderin datasta (P8, 010 O9). |
| HTTP | Selaimen ja Noden `fetch` ohuen `api/client.ts`:n takana | Palvelimella osoite on API:n sisäinen osoite ([asetukset.md](asetukset.md)), selaimessa `/api`. Selaimessa client liittää access-tokenin ja uusii sen refresh-evästeellä vanhentuessa (002). |
| Salasanan tiivistys | Selaimen `crypto.subtle.digest("SHA-256")` | K3b ilman pakettia. |
| Kielet | `react-i18next`, käännökset `app/i18n/fi.json` ja `en.json` | Kiinteät tekstit kahdella kielellä (010). Kieli luetaan osoitteesta myös palvelimella, joten HTML tulee oikealla kielellä. |
| Tyylit | CSS Modules ja CSS-muuttujat (`theme/theme.css`) | Ei UI-kirjastoa. Teema on yhdessä paikassa. |
| Tila | React-tila ja `SessionContext` | Ei Reduxia. Access-token on vain muistissa (A84). |
| Kävijätilastot | Google Analytics 4 (A80), Googlen oma skripti ladataan vasta suostumuksen jälkeen `consent/analytics.ts`:ssä | 010 O8. Ei npm-pakettia. Mittaustunnus on asetus ([asetukset.md](asetukset.md)). Tietosuojaselosteessa on kerrottava, että tiedot menevät Googlelle (Havainnot.md). |
| Testit | Vitest ja React Testing Library | Ei selaintestejä (ks. Ei-tavoitteet). |
| Laatu | ESLint ja Prettier | Samat säännöt kuin backendissä, `any` kielletty. |

### Kansiorakenne

```
web/
  package.json  vite.config.ts  react-router.config.ts  tsconfig.json  eslint.config.js
  public/        favicon, og-default.jpg ja muut kiinteät tiedostot (ui.md)
    fonts/       Montserrat ja Alata WOFF2-muodossa, ei Googlen fonttipalvelua (ui.md)
    sivusto/     logo ja etusivun kuvat WebP:nä, tehty kansion Kuvia/ alkuperäisistä (ui.md, A99); ei /kuvat, joka on API:n
  app/
    root.tsx      (HTML-runko, kieli, evästeruutu)
    routes.ts     (reittilista, ui.md:n sivut)
    routes/
      public/     layout.tsx  home.tsx  service.tsx  blog.tsx  blog-post.tsx  ride-order.tsx  privacy.tsx  not-found.tsx
                  sitemap.xml.ts  robots.txt.ts
      admin/      layout.tsx  login.tsx  calendar.tsx  notes.tsx  blog-admin.tsx  users.tsx  vehicles.tsx
                  services-admin.tsx  announcements-admin.tsx  ride-orders.tsx  ride-order.tsx  account.tsx
    api/          client.ts  types.ts  auth.ts  users.ts  vehicles.ts  shifts.ts  notes.ts
                  blog.ts  rideOrders.ts  services.ts  announcements.ts  site.ts
    auth/         session.ts  SessionContext.tsx  adminLoader.ts  RequireLogin.tsx  returnPath.ts  hashPassword.ts
    i18n/         index.ts  language.ts  LanguageProvider.tsx  dates.ts  fi.json  en.json
    seo/          pageMeta.ts  structuredData.ts  config.ts  (otsikko, kuvaus, hreflang, og:image, JSON-LD; A91)
    consent/      ConsentBanner.tsx  consentStore.ts  analytics.ts
    theme/        theme.css
    components/   (jaetut osat: Button, Form, fields, Message, DataView, ConfirmDialog, CallButton, ResponsiveImage, ...)
  tests/          (peilaa app-rakennetta; support/ = fake-API, testidata ja sivun avaaminen)
```

### Suunta

- Hallintasivun `clientLoader` kutsuu `auth/adminLoader`ia: se tarkistaa kirjautumisen ja roolin ennen hakua ja palauttaa tiedot lupauksena, jotta sivu näyttää latauksen (`components/DataView`).
- Lomakkeet tehdään `components/Form`illa. Lähetyspainike on estetty, kunnes JavaScript on valmis, koska muuten selain lähettäisi henkilötiedot osoitteessa (kiellot 2 ja 5).
- `routes/` saa käyttää `components/`, `api/`, `auth/`, `i18n/`, `seo/` ja `consent/`. Muut eivät käytä `routes/`.
- Vain `api/` kutsuu `fetch`iä.
- `api/types.ts` peilaa [rajapinta.md](rajapinta.md):n kenttiä ja on ainoa paikka, jossa API:n muoto tunnetaan. Backendin tyyppejä ei importata, jotta frontend ja backend pysyvät erillisinä.
- Palvelimella piirtyvä koodi ei saa käyttää selaimen olioita (`window`, `localStorage`) suoraan. Selaimen asiat (evästeruutu, tilastot, istunto) tehdään `useEffect`issä tai `clientLoader`issa.

### Frontendin kiellot

1. Älä toteuta liiketoimintasääntöjä. Pakollisuuden ja pituuden saa tarkistaa käyttäjän avuksi, mutta hylkäyksen syy tulee API:n virhekoodista. Poikkeus: salasanan pituus (K3) tarkistetaan vain frontissa, koska backend ei näe salasanaa.
2. Älä lähetä salasanaa selväkielisenä. Jokainen salasanakenttä tiivistetään `hashPassword`-funktiolla ennen lähetystä (K3b).
3. Älä tallenna access-tokenia `localStorage`en tai `sessionStorage`en. Se on vain muistissa, ja refresh-token on httpOnly-evästeessä, jota JavaScript ei näe (A84).
4. Älä hae julkisen sivun sisältöä vasta selaimessa (`useEffect`). Julkisen sivun data tulee `loader`ista, jotta se on palvelimen HTML:ssä (A79).
5. Älä lähetä kyytitilauslomaketta frontendin palvelimen kautta. Selain lähettää sen suoraan API:lle, jotta API näkee tilaajan oikean IP-osoitteen (R5, R6).
6. Älä tee julkisesta sivusta sellaista, jolta puuttuu oma otsikko, kuvaus, `canonical`, kieliversioiden linkit tai yksi H1 (P6, P8, 010 O9). Kuvalla on aina `alt`-teksti (B9; tyhjä vain koristekuvalla), leveys ja korkeus.
7. Älä kirjoita tekstiä komponenttiin. Jokainen kiinteä teksti on käännösavain molemmilla kielillä. SuperAdminin kirjoittama sisältö (palvelut, ilmoitukset) tulee API:sta sivun kielellä.
8. Älä kirjoita lukuja koodiin (pituudet, rajat, sivukoot). Ne tulevat API:sta (`GET /api/settings`).
9. Älä laske aikaan perustuvia tiloja selaimen kellolla (voiko vuoroa muokata, onko ilmoitus voimassa, voiko tilausta hyväksyä). Vastaus kertoo ne lipuilla (`canEdit`, `canAccept`).
10. Älä lue roolia tokenista. Nykyinen käyttäjä ja rooli haetaan API:sta (`GET /api/me`); piilotettu valikkokohta on vain mukavuutta, ei suojaus.
11. Älä käytä `dangerouslySetInnerHTML`:ää. Käyttäjän teksti näytetään tekstinä. Ainoa poikkeus on `seo/structuredData.ts`:n JSON-LD, joka muodostetaan `JSON.stringify`:llä ja jossa `<` korvataan merkinnällä `\u003c`.
12. Älä lataa kävijätilastojen skriptiä ennen suostumusta (010 O8).
13. Älä lisää npm-pakettia, jota Teknologiat-taulukko ei nimeä.

### Frontendin testit

Testit ajetaan komennolla `npm test` ilman selainta ja ilman backendia. API korvataan käsin kirjoitetulla fake-moduulilla.

- **Palvelinpiirtotestit:** jokainen julkinen reitti piirretään palvelimella fake-datalla, ja HTML:stä tarkistetaan sisältö, yksi H1, `<title>`, kuvaus, `canonical`, `hreflang`-linkit ja kuvien `alt`-tekstit (P6, P8, 010 O9).
- **Sivutestit:** jokaiselle sivulle tilat lataus, tyhjä, virhe ja onnistunut näkymä ([ui.md](ui.md)).
- **Roolitestit:** hallintasivut näkyvät vain kirjautuneelle ja SuperAdminin sivut vain SuperAdminille; kirjautumaton ohjataan kirjautumiseen.
- **Käännöstestit:** `fi.json` ja `en.json` sisältävät samat avaimet, ja jokaiselle virhekoodille on käännös `errors.<CODE>`.
- **Kielitesti:** `/en`-alkuinen osoite piirtyy englanniksi jo palvelimella, ja kielen vaihto vie saman sivun toiseen kieliversioon (010).
- **Sivukarttatesti:** `sitemap.xml` sisältää näkyvät palvelut ja blogipostaukset molemmilla kielillä, mutta ei piilotettuja palveluita eikä hallintasivuja.
- **Salasanatesti:** lomakkeen lähettämä arvo on 64 heksamerkin tiiviste, ei kirjoitettu salasana (K3b).
- **Suostumustesti:** tilastoja ei ladata ennen hyväksyntää eikä Vain välttämättömät -valinnan jälkeen (010 A10–A13).

```
cd web
npm run build      →  virheetön
npm run lint       →  0 virhettä
npm test           →  läpi
npm run typecheck  →  virheetön (React Routerin generoidut reittityypit mukana)
```

## Hakukonenäkyvyys (A79)

Asiakas: "Mennään hakukoneoptimointi edellä." Siksi julkiset sivut piirretään palvelimella. Pelkkä selaimessa piirtyvä React-sivu olisi hakukoneille huonompi, ja vain otsikkotietojen lisääminen palvelimella (luonnoksen aiempi oletus) jättäisi sisällön JavaScriptin varaan.

| Mitä | Missä |
|------|-------|
| Sisältö ja yksi H1 valmiina HTML:ssä | Julkisten reittien `loader` ja palvelinpiirto (P6) |
| Selaimen otsikko ja hakutuloksen kuvaus sivun kielellä | Reitin `meta` (P8) |
| `canonical` ja kieliversioiden linkit (`hreflang` fi, en ja `x-default`) | `seo/pageMeta.ts` (010 O4, O9) |
| Hakutuloksen ja somejaon kuva (`og:image`) | Palvelun tai postauksen kuva; muuten sivuston oletuskuva (ui.md) |
| Kuvien tiedostonimet sivun osoitetunnuksen mukaan, esim. `/kuvat/palvelut/kela-kyydit.webp` | API:n kuvatallennus (A88) |
| Kevyet kuvat: WebP, enimmäisleveys ja `width`/`height`, jotta sivu ei hypi | `sharp` (A90) ja `ResponsiveImage`-komponentti |
| Blogipostauksella oma osoite otsikosta, esim. `/blogi/uusi-mersu-kalustoon` | Kuten palvelun osoitetunnus P7 (A89) |
| Yrityksen tiedot Googlen paikallishakuun (JSON-LD: taksiyritys, nimi, puhelin, alue) | `seo/structuredData.ts` (A91) |
| `sitemap.xml` näkyvistä palveluista ja blogipostauksista sekä `robots.txt`, joka sulkee hallintasivut pois | Frontendin resurssireitit |
| Tuntematon osoite palauttaa statuksen 404, ei tyhjää sivua statuksella 200 | `not-found.tsx` (010 H1–H4) |

Päätös on kirjattu: [ADR 0001](adr/0001-palvelinpiirto.md).

## Ei-tavoitteet

Agentti ei rakenna näitä, vaikka ne tuntuisivat luontevilta:

- Ei selaintestejä (Playwright, Cypress). Kriteerit ajetaan HTTP:llä API-testeinä, ja frontend testataan komponenttitasolla.
- Ei Dockeria eikä CI:tä. Ei pilvipalveluiden erityispalveluita (A82).
- Ei mikropalveluita eikä erillistä tiedostopalvelinta: kuvat ovat palvelimen levyllä (A7).
- Ei CQRS:ää, domain-eventtejä eikä viestijonoa. Sähköposti lähetetään use casesta suoraan.
- Ei ajastimia palvelinprosessissa (kielto 12).
- Ei OAuthia eikä kolmannen osapuolen kirjautumista. Kirjautuminen on sähköposti ja salasana (A1).
- Ei Next.js:ää eikä muuta kehystä Viten, React Routerin ja Expressin tilalle (A79).
- Ei asetusten muokkausta sivustolta: asetukset ovat konfiguraatiota ([asetukset.md](asetukset.md)).
- Ei demodataa käynnistyksessä. Seed luo vain alun autot ja palvelut (Domain.md, A56), ja SuperAdminit luodaan komentoriviltä (K7).
- Speksien ei-tavoitteet pätevät sellaisenaan (esim. blogin luonnokset ja ajastettu julkaisu, 006).

## Valmis

Sanoin, ei skriptinä:

- Kerrokset ovat omissa kansioissaan, ja väärän suunnan import kaataa `npm run lint`:n ja arkkitehtuuritestin.
- Domain-testit eivät avaa tietokantaa eivätkä käynnistä palvelinta, ja kelloa voi siirtää odottamatta.
- Samaa autoa tai kuljettajaa ei saa kahteen päällekkäiseen vuoroon edes kahdella samanaikaisella pyynnöllä.
- Selväkielinen salasana ei päädy backendiin, ja tietokannassa on vain bcrypt-tiiviste.
- Poistetun käyttäjän access-token lakkaa toimimasta heti, ja roolin muutos vaikuttaa seuraavaan pyyntöön.
- Kyytitilaus tallentuu, vaikka sähköposti epäonnistuisi, ja yli kuukauden vanhat tilaukset poistuvat vuorokauden sisällä.
- Asetuksen muutos vaikuttaa uusiin pyyntöihin ilman koodimuutosta.
- Julkisten sivujen sisältö, H1, otsikko, kuvaus, kieliversioiden linkit ja kuvat ovat jo palvelimen lähettämässä HTML:ssä, ja kuvien tiedostonimet kertovat, mitä kuvassa on.
- `npm run build`, `npm run lint` ja `npm test` menevät läpi sekä `server/`- että `web/`-kansiossa.

## Kysymykset ja vastaukset

Numerointi jatkuu (edellinen A78). Kirjoita vastaus Vastaus-sarakkeeseen; tyhjä = edetään oletuksella.

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A79 | Miten julkiset sivut näkyvät hakukoneille? Vaihtoehdot: (a) Express lisää valmiiseen React-sivuun sivukohtaisen otsikon, kuvauksen ja kuvan, ja sisältö piirtyy selaimessa; (b) koko sivu piirretään palvelimella (Viten SSR), mikä on hakukoneille paras mutta monimutkaisempi; (c) vaihdetaan kehykseen, joka tekee tämän valmiiksi (esim. Next.js), mikä muuttaa tilauksen tekniikkaa. | (a). Google näkee selaimessa piirtyvän sisällön, ja otsikko, kuvaus ja kuva ovat HTML:ssä kaikille. | Hakukoneoptimointi edellä. SuperAdminin lisäämien uusien sisältöjen kuvat nimetään sisällön mukaan (asiakas 2026-12-23). → (c) ilman kehyksen vaihtoa: React Routerin palvelinpiirto (ks. Hakukonenäkyvyys). |
| A80 | Mikä kävijätilastotyökalu? (a) Google Analytics 4: ilmainen ja tuttu, vaatii suostumuksen, ja tiedot menevät Googlelle; (b) Umami tai Plausible: kevyt eikä käytä evästeitä, mutta vaatii oman asennuksen tai maksullisen palvelun. | (a) Google Analytics 4, ladataan vasta suostumuksen jälkeen (010 O8). | Ensin "ei Google Analyticsia", sitten muutettu: "käytä Google Analyticsia" (asiakas 2026-12-23). → (a) |
| A81 | Miten yli kuukauden vanhat kyytitilaukset poistetaan (R10)? (a) palvelimen cron ajaa komennon kerran vuorokaudessa; (b) ajastin Node-prosessin sisällä; (c) poisto jokaisen tilauslistan haun yhteydessä. | (a). Palvelinprosessi pysyy yksinkertaisena, ja komento on testattavissa samalla use casella. | Oletus |
| A82 | Missä sivusto ajetaan tuotannossa? | Yksi Linux-virtuaalipalvelin (EU:ssa): nginx ja HTTPS (Let's Encrypt) edessä, kaksi Node-prosessia systemd-palveluina (API ja frontendin palvelinpiirto) ja PostgreSQL samalla koneella. | Oletus |
| A83 | Mitä tietokantaa API-testit käyttävät? Exclusion constraint (V2, V3) on PostgreSQL:n ominaisuus, joten SQLite ei käy. | Paikallinen PostgreSQL, erillinen tietokanta `taksimikkeli_test`, joka tyhjennetään ennen jokaista testitiedostoa. API-testit ajetaan peräkkäin. | Oletus |
| A84 | Missä selain säilyttää tokenit (speksi 002 jätti tämän ADR:lle)? | Refresh-token httpOnly-, Secure- ja SameSite=Strict-evästeessä, joka lähetetään vain osoitteeseen `/api/auth`. Access-token vain muistissa; sivun uudelleenlatauksen jälkeen haetaan uusi refresh-evästeellä. JavaScript ei näe refresh-tokenia, joten XSS ei voi varastaa sitä. | Oletus |
| A85 | Saako API-kerros käyttää pyyntöjen jäsennykseen `zod`-pakettia? | Kyllä, vain API-kerroksessa. Ilman sitä jokaisen reitin kenttätarkistus kirjoitetaan käsin. | Oletus |
| A86 | Saako aikavyöhykelaskentaan käyttää `date-fns`- ja `@date-fns/tz`-paketteja? Kalenterin päivä ja kesäaika (Europe/Helsinki) ovat käsin laskettuina virhealttiita. | Kyllä, backendissä ja frontendissä. | Oletus |
| A87 | Mikä kävijätilastotyökalu Google Analyticsin tilalle (A80)? (a) Umami omalla palvelimella: ilmainen, tiedot pysyvät omalla koneella, ei evästeitä; (b) Plausible pilvipalveluna: EU:ssa, ei evästeitä, maksullinen (noin 9 €/kk); (c) ei tilastoja lainkaan. | (a) Umami samalla palvelimella ja samassa PostgreSQL:ssä omana tietokantanaan. Evästeruutu säilyy kuten speksissä 010 (tilastot vasta suostumuksella), vaikka Umami ei evästeitä käytäkään. | Ei tarpeen: A80 muutettiin Google Analyticsiksi. |
| A88 | Miten kuvatiedosto nimetään (asiakkaan toive A79)? | Nimi muodostetaan sivun osoitetunnuksesta samoin kuin P7: palvelun kuva `/kuvat/palvelut/kela-kyydit.webp`, blogin kuva `/kuvat/blogi/uusi-mersu-kalustoon.webp`. Kun kuva vaihdetaan, nimeen lisätään numero (`kela-kyydit-2.webp`), jotta selain ja hakukone eivät näytä vanhaa kuvaa välimuistista. Nimi ei muutu, jos otsikkoa muokataan (kuten P7). Lisätään sääntö B11 Domain.md:hen. | Oletus |
| A89 | Saako blogipostaus oman osoitteen otsikosta? Nyt postauksen osoitetta ei ole määritelty, ja kuvan nimi (A88) tarvitsee sen. | Kyllä: `/blogi/<osoitetunnus>` ja `/en/blogi/<osoitetunnus>`, muodostus kuten P7. Tunnus ei muutu muokatessa. Postaus näkyy kummallakin kielipolulla samalla tekstillä, koska se kirjoitetaan yhdellä kielellä (A21), ja `canonical` osoittaa kirjoituskielen polkuun. Muutos Domain.md:hen (BlogPost) ja speksiin 006. | Oletus |
| A90 | Muunnetaanko ladatut kuvat WebP-muotoon ja pienennetään? Sivun nopeus vaikuttaa hakusijoitukseen, ja puhelimen kuva voi olla 4000 px leveä. | Kyllä: aina WebP, enimmäisleveys 1600 px (asetus), pienempää kuvaa ei suurenneta. Täydentää sääntöä B8 (alkuperäistä ei säilytetä). | Oletus |
| A91 | Lisätäänkö sivuille Googlen paikallishakua varten rakenteinen tieto yrityksestä (nimi, puhelin, toiminta-alue Mikkeli, logo)? | Kyllä, kaikille julkisille sivuille. Tiedot ovat kiinteitä asetuksia, eivät SuperAdminin muokattavia. | Oletus |
| A106 | Missä kirjautumisen epäonnistuneet yritykset (J2) tallennetaan? Kansiorakenteessa on `domain/auth/LoginAttempts.ts`, mutta porttilistassa ei ole sille repositoriota. Yritykset on tallennettava myös sähköposteille, joita ei ole (001 O5), joten ne eivät voi olla käyttäjän rivillä. | Uusi portti `domain/ports/LoginAttemptRepository.ts` (`findByEmail`, `save`), Prisma-toteutus ja taulu `login_attempts` (sähköposti pienillä kirjaimilla avaimena, `failed_count`, `locked_until`). Kuuluu `UnitOfWork`in repositorioihin. Testit (001) olettavat tämän. | Edetään oletuksella (2026-12-24) |
| A107 | Missä testataan SuperAdmin-komennon salasanan pituus (K3; 001 A11, H12)? Komento tarkistaa pituuden ennen SHA-256-tiivistystä, joten use case ei näe sitä. Kansiorakenteessa ei ole testikansiota komennoille. | Uusi kansio `server/tests/cli/`. Komennon logiikka on funktiossa, joka saa kysymykset ja use casen parametreina, joten sen voi testata ilman päätettä. Siihen asti A11 ja H12 ovat `it.todo` use case -testissä. | Edetään oletuksella (2026-12-24) |
| A108 | Kuka antaa uudelle riville tunnisteen (UUID)? Domain ja Application eivät saa käyttää `node:crypto`a (kielto 3). | Repositorio: `UserRepository.nextId()` ja vastaavat. Prisma-toteutus käyttää `crypto.randomUUID()`:tä, ja testin fake antaa ennustettavat tunnisteet. Ei uutta porttia. | Edetään oletuksella (2026-12-24) |
| A109 | Mikä Prisman versio? Prisma 7:stä alkaen client vaatii ajurisovittimen: paketit `@prisma/adapter-pg` ja `pg`, joita Teknologiat-taulukko ei nimeä. Prisma 6 toimii ilman niitä, mutta se on edellinen pääversio. | Prisma 7 ja `@prisma/adapter-pg` + `pg`. Ne ovat Prisman virallinen tapa yhdistää PostgreSQL:ään, eikä vanhaa versiota kannata aloittaa uuteen projektiin. Lisätään Teknologiat-taulukkoon. | Prisma 7 (2026-12-23) |
| A110 | Miten kuukausi- ja päivälaskenta Suomen ajassa tehdään (R2, R10, V7, M2)? Domain ja Application eivät saa käyttää `date-fns`iä. | Uusi portti `domain/ports/LocalTime.ts` (`startOfDay`, `dateOf`, `addDays`, `addMonths`). Toteutus on Infrastructuressa. | Edetään oletuksella (2026-12-24) |
| A113 | Missä testataan sähköpostien tekstit (ui.md, Sähköpostit)? | Uusi kansio `server/tests/infrastructure/`: `renderEmail` on puhdas funktio, joten sen voi testata ilman SMTP:tä. | Edetään oletuksella (2026-12-24) |
| A114 | Saako käyttää paketteja, joita Teknologiat-taulukot eivät nimeä mutta joita nimetyt paketit tarvitsevat? | Kyllä. `web/`: `@react-router/node`, `serve` ja `dev`, `isbot` (palvelinpiirto), `jsdom` ja `@testing-library/dom` (testit) sekä `@types/*`. `server/`: `@types/multer` ja `@types/nodemailer`. | Edetään oletuksella (2026-12-24) |
