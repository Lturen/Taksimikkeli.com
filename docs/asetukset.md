# Asetukset — Taksimikkeli

Tämä dokumentti kerää yhteen arvot, jotka [Domain.md](Domain.md), speksit ([001](specs/001-kirjautuminen.md)–[011](specs/011-muistiinpanot.md)), [arkkitehtuuri.md](arkkitehtuuri.md) ja [rajapinta.md](rajapinta.md) olettavat. Malli: [../../Pelihuone/docs/asetukset.md](../../Pelihuone/docs/asetukset.md).

Periaate: **sääntö on koodissa, luku on asetuksissa.** Esimerkiksi "vuoron kesto on enintään enimmäiskesto" on sääntö (V1). Enimmäiskeston arvo (24 h) on asetus ([arkkitehtuuri.md](arkkitehtuuri.md), kielto 7).

**Tila: valmis.** Kysymysten A95–A96 ja A104 vastaukset ovat tiedoston lopussa.

## Miten asetukset kulkevat järjestelmässä

- Asetukset ovat ympäristömuuttujia. Kehityksessä ne luetaan `.env`-tiedostosta (`node --env-file`), tuotannossa palvelimen `.env`-tiedostosta, jonka systemd-palvelu lataa. `.env` ei mene gitiin; gitissä on `.env.example`, jossa ovat avainten nimet ja keksityt arvot ([.gitignore](../.gitignore)).
- Backendissä ympäristömuuttujat luetaan yhdessä paikassa (`server/src/infrastructure/settings/EnvSettings.ts`), joka toteuttaa `Settings`-portin. Domain ja Application saavat arvot portin kautta tai parametrina, eivätkä tiedä, mistä ne tulevat.
- Frontendillä (`web/`) on omat ympäristömuuttujansa ([Frontendin asetukset](#frontendin-asetukset)). Rajat, jotka frontend tarvitsee lomakkeissa, se hakee API:sta (`GET /api/settings`), jotta luku on vain yhdessä paikassa.
- **Asetukset tarkistetaan käynnistyksessä.** Jos pakollinen arvo puuttuu tai on virheellinen (esim. ei luku, negatiivinen, salaisuus liian lyhyt), palvelin ei käynnisty vaan kertoo, mikä asetus on virheellinen. Salaisuuden arvoa ei tulosteta.
- **Muutos vaatii uudelleenkäynnistyksen**, mutta ei koodimuutosta eikä uutta käännöstä.
- **Muutos koskee vain uusia toimintoja.** Jo tallennettuja vuoroja, postauksia tai tilauksia ei tarkisteta uudelleen. Esimerkiksi enimmäiskeston lyhentäminen ei tee olemassa olevasta 24 tunnin vuorosta virheellistä, mutta sen muokkaus tarkistetaan uudella arvolla.
- Oletusarvo tarkoittaa arvoa, joka on `.env.example`-tiedostossa ja testien kiinteistöissä. Koodissa ei ole oletusarvoja.

Sarake **Julkinen** kertoo, palauttaako `GET /api/settings` arvon ([rajapinta.md](rajapinta.md), Settings). Sarake **Tila** kertoo, onko arvo asiakkaan vahvistama vai suunnittelijan oletus ([specs.md](specs.md), Oletukset, jotka odottavat asiakkaan vahvistusta).

## Kirjautuminen ja tokenit

| Muuttuja | Kuvaus | Oletus | Julkinen | Missä käytetään | Tila |
|---|---|---|---|---|---|
| `PASSWORD_MIN_LENGTH` | Salasanan vähimmäispituus merkkeinä. Tarkistetaan frontissa ja SuperAdmin-komennossa (backend näkee vain tiivisteen). | 8 | `passwordMinLength` | K3, 001 H12, 003 H7 | Odottaa vahvistusta |
| `PASSWORD_MAX_LENGTH` | Salasanan enimmäispituus | 128 | `passwordMaxLength` | K3 | Odottaa vahvistusta |
| `LOGIN_MAX_FAILED_ATTEMPTS` | Epäonnistuneet yritykset ennen estoa | 5 | ei | J2, 001 H8 | Vahvistettu (A22) |
| `LOGIN_LOCKOUT_MINUTES` | Eston kesto viidennestä yrityksestä laskien | 15 | ei | J2, 001 O3 | Vahvistettu (A22) |
| `ACCESS_TOKEN_MINUTES` | Access-tokenin voimassaolo | 15 | ei | J3, 002 O1 | Odottaa vahvistusta |
| `REFRESH_TOKEN_DAYS` | Refresh-tokenin voimassaolo luonnista tai uusimisesta | 7 | ei | J5, 002 O1, O2 | Odottaa vahvistusta |
| `BCRYPT_COST` | bcryptin työmäärä (log2-kierrokset) | 12 | ei | K4 | Päätetty |

## Käyttäjät, autot ja vuorot

| Muuttuja | Kuvaus | Oletus | Julkinen | Missä käytetään | Tila |
|---|---|---|---|---|---|
| `USER_NAME_MAX_LENGTH` | Käyttäjän nimen enimmäispituus (vähintään 1) | 100 | `userNameMaxLength` | 003 O3 | Odottaa vahvistusta |
| `EMAIL_MAX_LENGTH` | Sähköpostin enimmäispituus merkkeinä välilyöntien poiston jälkeen | 100 | `emailMaxLength` | K2, A105 | Vahvistettu (A105) |
| `VEHICLE_NAME_MAX_LENGTH` | Auton nimen enimmäispituus | 100 | `vehicleNameMaxLength` | C2 | Päätetty |
| `REGISTRATION_NUMBER_MAX_LENGTH` | Rekisterinumeron enimmäispituus | 10 | `registrationNumberMaxLength` | C2 | Päätetty |
| `TAXI_NUMBER_MAX_LENGTH` | Autonumeron enimmäispituus numeroina | 10 | `taxiNumberMaxLength` | C2, A63 | Odottaa vahvistusta |
| `MAX_SEATS` | Auton suurin paikkamäärä (vähintään 1) | 8 | `maxSeats` | C2, 004 O7 | Odottaa vahvistusta |
| `SHIFT_MAX_HOURS` | Vuoron enimmäiskesto | 24 | `shiftMaxHours` | V1, 005 H6 | Odottaa vahvistusta |
| `SHIFT_INFO_MAX_LENGTH` | Vuoron lisätiedon enimmäispituus | 500 | `shiftInfoMaxLength` | Domain.md V10, A95 | Vahvistettu (vastaus A95) |
| `CALENDAR_MAX_RANGE_DAYS` | Kalenterihaun enimmäisväli päivinä (molemmat päät mukaan lukien) | 62 | `calendarMaxRangeDays` | V7, 005 H18 | Odottaa vahvistusta |
| `NOTE_MAX_LENGTH` | Muistiinpanon enimmäispituus | 2500 | `noteMaxLength` | M1 | Vahvistettu (asiakkaan lisäys) |
| `NOTES_PAGE_SIZE` | Muistiinpanoja sivulla | 20 | ei (vastauksen `pageSize`) | 011 O9 | Vahvistettu (A77) |

## Blogi, palvelut, ilmoitukset ja kuvat

| Muuttuja | Kuvaus | Oletus | Julkinen | Missä käytetään | Tila |
|---|---|---|---|---|---|
| `BLOG_TITLE_MAX_LENGTH` | Blogipostauksen otsikon enimmäispituus | 150 | `blogTitleMaxLength` | B1 | Odottaa vahvistusta |
| `BLOG_CONTENT_MAX_LENGTH` | Blogipostauksen sisällön enimmäispituus | 10000 | `blogContentMaxLength` | B1 | Odottaa vahvistusta |
| `BLOG_PAGE_SIZE` | Postauksia sivulla | 10 | ei (vastauksen `pageSize`) | 006 O2 | Odottaa vahvistusta |
| `SERVICE_TITLE_MAX_LENGTH` | Palvelun otsikon enimmäispituus kummallakin kielellä | 100 | `serviceTitleMaxLength` | P1 | Odottaa vahvistusta |
| `SERVICE_DESCRIPTION_MAX_LENGTH` | Palvelun kuvauksen enimmäispituus kummallakin kielellä | 2000 | `serviceDescriptionMaxLength` | P1 | Odottaa vahvistusta |
| `ANNOUNCEMENT_TITLE_MAX_LENGTH` | Ilmoituksen otsikon enimmäispituus | 100 | `announcementTitleMaxLength` | I1 | Päätetty |
| `ANNOUNCEMENT_CONTENT_MAX_LENGTH` | Ilmoituksen sisällön enimmäispituus | 2000 | `announcementContentMaxLength` | I1 | Päätetty |
| `ANNOUNCEMENTS_ON_HOME_PAGE` | Etusivulla näkyvien ilmoitusten enimmäismäärä | 5 | ei | I4, 008 O4 | Vahvistettu (A66) |
| `IMAGE_MAX_BYTES` | Alkuperäisen kuvatiedoston enimmäiskoko tavuina, raja mukaan lukien (15 × 1024 × 1024) | 15728640 | `imageMaxBytes` | B2, 006 O7 | Vahvistettu (A104, korvaa A7:n 5 MB) |
| `IMAGE_ALT_MAX_LENGTH` | Kuvan kuvaustekstin enimmäispituus (palvelussa kummallakin kielellä) | 150 | `imageAltMaxLength` | B9 | Vahvistettu (A51) |
| `IMAGE_MAX_WIDTH_PX` | Tallennetun kuvan enimmäisleveys; kapeampaa ei suurenneta | 1600 | ei | B8 | Vahvistettu (A90) |
| `IMAGE_WEBP_QUALITY` | WebP-muunnoksen laatu (1–100) | 80 | ei | B8 | Päätetty |
| `UPLOADS_DIR` | Kansio, johon kuvat tallennetaan; tarjoillaan osoitteesta `/kuvat` | `../uploads` (repon juuren `uploads/`) | ei | B2, B11 | Päätetty |

Sallitut kuvatyypit (JPEG, PNG ja WebP) eivät ole asetus vaan sääntö (B2), koska kuvankäsittely tukee vain niitä.

## Kyytitilaus

| Muuttuja | Kuvaus | Oletus | Julkinen | Missä käytetään | Tila |
|---|---|---|---|---|---|
| `PICKUP_MIN_HOURS_AHEAD` | Noutoaika vähintään näin monta tuntia nykyhetkestä | 2 | `pickupMinHoursAhead` | R2 | Vahvistettu (A68) |
| `PICKUP_MAX_MONTHS_AHEAD` | Noutoaika enintään näin monta kalenterikuukautta nykyhetkestä | 3 | `pickupMaxMonthsAhead` | R2 | Vahvistettu (A68) |
| `RIDE_ORDER_NAME_MAX_LENGTH` | Tilaajan nimen enimmäispituus | 100 | `rideOrderNameMaxLength` | 009 O1 | Vahvistettu (A71) |
| `RIDE_ORDER_PHONE_MIN_LENGTH` | Puhelinnumeron vähimmäispituus | 5 | `rideOrderPhoneMinLength` | 009 O1 | Vahvistettu (A71) |
| `RIDE_ORDER_PHONE_MAX_LENGTH` | Puhelinnumeron enimmäispituus | 20 | `rideOrderPhoneMaxLength` | 009 O1 | Vahvistettu (A71) |
| `RIDE_ORDER_ADDRESS_MAX_LENGTH` | Nouto-osoitteen ja määränpään enimmäispituus | 200 | `rideOrderAddressMaxLength` | 009 O1 | Vahvistettu (A71) |
| `RIDE_ORDER_DETAILS_MAX_LENGTH` | Lisätietojen enimmäispituus | 1000 | `rideOrderDetailsMaxLength` | 009 O1 | Vahvistettu (A71) |
| `RIDE_ORDER_MESSAGE_MAX_LENGTH` | SuperAdminin viestin enimmäispituus | 1000 | `rideOrderMessageMaxLength` | R14 | Odottaa vahvistusta |
| `RIDE_ORDERS_PER_IP_PER_HOUR` | Kyytitilauksia samasta IP-osoitteesta tunnissa | 5 | ei | R6 | Odottaa vahvistusta |
| `RIDE_ORDER_RETENTION_MONTHS` | Kuinka monen kuukauden jälkeen tilaus poistetaan luonnista laskien | 1 | ei | R10 | Vahvistettu (A14) |

**Poiston ajastus** ei ole sovelluksen asetus vaan palvelimen cron-rivi, joka ajaa komennon `npm run purge:ride-orders` kerran vuorokaudessa, esim. kello 03:00 (A81, A93, 009 O11). Rivi kuvataan README.md:n käyttöönotto-ohjeessa.

## Sähköposti

| Muuttuja | Kuvaus | Oletus | Missä käytetään |
|---|---|---|---|
| `EMAIL_MODE` | `smtp` lähettää oikeasti, `console` kirjoittaa viestin konsoliin. Tuotannossa käynnistys epäonnistuu, jos arvo on `console`. | kehityksessä `console`, tuotannossa pakollinen `smtp` | R7, R12 |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | Sähköpostipalvelimen tiedot. **Salaisuus.** | ei oletusta, pakollinen kun `EMAIL_MODE=smtp` | R7, R12 |
| `EMAIL_FROM` | Lähettäjäosoite | `noreply@taksimikkeli.com` (A96) | R7, R12 |
| `EMAIL_REPLY_TO` | Vastausosoite tilaajalle lähtevissä viesteissä | `mikko@taksimikkeli.com` (A96) | R12 |

SuperAdminien osoitteet, joihin uusi kyytitilaus ilmoitetaan (R7), haetaan tietokannasta (SuperAdmin-roolin käyttäjät, joita ei ole poistettu). Ne eivät ole asetus.

## Palvelin ja ympäristö

| Muuttuja | Kuvaus | Oletus | Missä käytetään |
|---|---|---|---|
| `NODE_ENV` | `development`, `test` tai `production` | `development` | Tarkistukset käynnistyksessä |
| `PORT` | API:n portti | 3001 | [arkkitehtuuri.md](arkkitehtuuri.md) |
| `DATABASE_URL` | PostgreSQL-yhteys. **Salaisuus.** Testeissä oma tietokanta `taksimikkeli_test` (A83) tiedostossa `.env.test`. | ei oletusta, pakollinen | Prisma |
| `JWT_SECRET` | Access-tokenin allekirjoitusavain (HS256), vähintään 32 satunnaista tavua. **Salaisuus.** Vaihto kirjaa kaikki ulos 15 minuutin kuluessa. | ei oletusta, pakollinen | J3 |
| `PUBLIC_SITE_URL` | Sivuston julkinen osoite ilman loppukauttaviivaa, esim. `https://taksimikkeli.com`. Sähköpostin "Avaa tilaus" -linkki ja evästeen Secure-lippu. | kehityksessä `http://localhost:5173`, tuotannossa pakollinen `https://`-osoite | R7, R13, A84 |
| `TRUST_PROXY` | Luotetaanko nginxin `X-Forwarded-For`-otsikkoon, jotta `req.ip` on kävijän osoite | kehityksessä `false`, tuotannossa `true` | R5, R6, kielto 13 |
| `TIME_ZONE` | Aikavyöhyke, jossa päivät ja kellonajat tulkitaan | `Europe/Helsinki` | 005 O1, 008 O2, 009 O2, 011 O5 |
| `COMPANY_NAME` | Yrityksen nimi blogipostauksen `byline`-kentässä, kun kirjoittaja ei näytä omaa nimeään | `VO-LA Verner Oy` | B10 |

## Frontendin asetukset

Nämä ovat `web/`-kansion `.env`-tiedostossa. Ne eivät ole salaisuuksia, koska ne näkyvät sivun HTML:ssä tai selaimessa.

| Muuttuja | Kuvaus | Oletus | Missä käytetään |
|---|---|---|---|
| `PORT` | Frontendin palvelinpiirron portti tuotannossa | 3000 | [arkkitehtuuri.md](arkkitehtuuri.md) |
| `API_INTERNAL_URL` | API:n osoite, jota palvelimella ajettava loader kutsuu | `http://127.0.0.1:3001` | A79 |
| `PUBLIC_SITE_URL` | Sama kuin backendissä. `canonical`, `hreflang`, `og:image` ja `sitemap.xml` tarvitsevat täyden osoitteen. | kuten backendissä | P8, 010 O9 |
| `GA_MEASUREMENT_ID` | Google Analytics 4:n mittaustunnus (`G-XXXXXXXXXX`). Tyhjä = tilastoja ei ladata lainkaan, esim. kehityksessä. | tyhjä kehityksessä, tuotannossa asiakkaan tunnus | A80, 010 O8 |
| `CONSENT_MAX_AGE_DAYS` | Kuinka kauan evästevalinta muistetaan | 365 | 010 O8 |
| `DEFAULT_OG_IMAGE` | Hakutuloksen ja somejaon kuva sivuille, joilla ei ole omaa kuvaa | `/og-default.jpg` (ui.md) | Hakukonenäkyvyys |

Yrityksen tiedot rakenteisessa tiedossa (A91): nimi, puhelin, sähköposti ja toiminta-alue ovat samoja kiinteitä tekstejä kuin yhteystiedoissa (010 O7, O13), joten ne ovat frontendin koodissa yhdessä paikassa (`app/seo/structuredData.ts`), eivät asetuksia. Muutos tehdään ohjelmoijan kautta kuten muihinkin kiinteisiin teksteihin.

## Mitä ei ole asetuksina

- **Säännöt**, kuten päällekkäisyyskielto (V2, V3), kertakäyttöinen refresh-token (J6) tai sallitut kuvatyypit (B2). Ne ovat aina voimassa.
- **Roolit ja niiden oikeudet** (K5, V5, C1, P2, I3, R8). Ne ovat koodissa.
- **Asiakkaan muokattava data**: autot, palvelut, ilmoitukset ja käyttäjät. Ne ovat tietokannassa, ja seed luo alkutilanteen (004 O1, 007 O9).
- **SuperAdminit.** Ne luodaan komentoriviltä (K7), eivät asetuksista.
- **Kiinteät tekstit**: kuljettajan esittely, Usein kysyttyä, yhteystiedot, Kelan tilausnumero ja puhelinnumero. Ne ovat frontendin käännöstiedostoissa (010 O13, [ui.md](ui.md)).
- **Ulkoasu** (värit, logo, favicon). Se kuuluu tiedostoon [ui.md](ui.md).
- **Asetusten muokkaus sivustolta.** Asetukset ovat konfiguraatiota ([arkkitehtuuri.md](arkkitehtuuri.md), Ei-tavoitteet).

## Kysymykset ja vastaukset

Numerointi jatkuu (edellinen A94). Kirjoita vastaus Vastaus-sarakkeeseen; tyhjä = edetään oletuksella.

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A95 | Vuoron lisätiedolle (SuperAdminin teksti vuorosta) ei ole määritelty enimmäispituutta. Mikä se on? | 500 merkkiä pelkkää tekstiä. Lisätään Domain.md:n sääntöön V1 tai uudeksi säännöksi ja speksin 005 raja-arvoihin. | Oletus |
| A96 | Mistä osoitteesta järjestelmän sähköpostit lähtevät, ja mihin tilaaja voi vastata? | Lähettäjä `noreply@taksimikkeli.com`. Tilaajalle lähtevän päätösviestin vastausosoite on `mikko@taksimikkeli.com`, joten tilaaja voi vastata suoraan yrittäjälle. SuperAdmineille lähtevillä viesteillä ei ole vastausosoitetta. | Oletus. Tarkistettu samalla, että SuperAdminit (myös Mikko) saavat jokaisesta uudesta kyytitilauksesta sähköpostin (R7). |
| A104 | Nostetaanko kuvan kokoraja 5 MB:stä? Raja koskee alkuperäistä tiedostoa ennen muunnosta, ja uusien puhelimien kuvat ovat usein 5–12 MB, joten suoraan puhelimesta lisätty kuva voi hylkääntyä. Tallennettava kuva pienennetään joka tapauksessa WebP:ksi enintään 1600 px leveäksi (B8), joten raja ei vaikuta sivuston nopeuteen. | 15 MB (`IMAGE_MAX_BYTES=15728640`). Vastaus viedään sääntöön B2 ja Domain.md:n sanastoon, speksien 006 (O7, A-kriteerin raja-arvo, H6) ja 007 (H7) raja-arvoihin, rajapinta.md:hen, specs.md:hen ja README.md:n nginx-rajaan (`client_max_body_size 16m`). Korvaa vastauksen A7 kokorajan. | Edetään 15 megatavulla |
