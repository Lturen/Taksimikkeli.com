# Taksimikkeli.com

Mikkeliläisen taksiyrityksen VO-LA Verner Oy:n verkkosivusto ja sovellus. Julkisella puolella ovat palvelut, ajankohtaiset ilmoitukset, kuljettajan esittely, kalusto, blogi ja kyytitilauslomake suomeksi ja englanniksi. Kirjautuneella puolella ovat vuorokalenteri, muistiinpanot ja blogin kirjoittaminen sekä SuperAdminin käyttäjien, autojen, palveluiden, ilmoitusten ja kyytitilausten hallinta.

## Tila

**Rakenteilla.** Backendissä ovat valmiina kirjautuminen, tokenit, käyttäjien hallinta, autot, vuorokalenteri, blogi, palvelut, ilmoitukset, kyytitilaukset, julkisen sivuston tiedot ja muistiinpanot (speksit 001–011). Muista spekseistä ja frontendistä on testit, mutta ei vielä koodia, joten `npm test` on punainen molemmissa kansioissa ja `web/` ei vielä käynnisty. Työn kulku: [LOKI.md](LOKI.md).

## Tekniikka

- **Backend:** Node + Express + TypeScript, Prisma ja PostgreSQL. Kerrokset `domain`, `application`, `infrastructure` ja `api` kansiossa `server/src/`.
- **Frontend:** React + TypeScript (Vite) ja React Router framework-tilassa. Julkiset sivut piirretään palvelimella hakukoneita varten ([ADR 0001](docs/adr/0001-palvelinpiirto.md)). Kansiossa `web/`.
- **Kirjautuminen:** sähköposti ja salasana, JWT access-token (15 min) ja refresh-token (7 pv) ([ADR 0002](docs/adr/0002-tokenien-sailytys.md), [ADR 0003](docs/adr/0003-salasanan-tiivistys.md)).
- **Kielet:** suomi ja englanti. API on englanniksi.

Tarkemmin: [docs/arkkitehtuuri.md](docs/arkkitehtuuri.md).

## Dokumentit

| Dokumentti | Sisältö |
|------------|---------|
| [AGENTS.md](AGENTS.md) | Ohje koodausagentille ja ihmiselle: lukujärjestys, työtapa ja pysähtymisen paikat. |
| [LOKI.md](LOKI.md) | Mitä on tehty ja mikä on seuraava askel. |
| [docs/Tilaus.md](docs/Tilaus.md) | Asiakkaan tilaus sellaisenaan. |
| [docs/Havainnot.md](docs/Havainnot.md) | Tarkennukset ja asiakkaan vastaukset. |
| [docs/Nykyinen-sivusto.md](docs/Nykyinen-sivusto.md) | Asiakkaan nykyisen sivuston sisältö. |
| [docs/Domain.md](docs/Domain.md) | Käsitteet, luokat ja liiketoimintasäännöt. |
| [docs/specs.md](docs/specs.md) ja [docs/specs/](docs/specs/) | Yksitoista speksiä Given–When–Then-kriteereinä. |
| [docs/arkkitehtuuri.md](docs/arkkitehtuuri.md) | Rakenne, kiellot ja testit. |
| [docs/rajapinta.md](docs/rajapinta.md) | API:n reitit, kentät ja virhekoodit. |
| [docs/asetukset.md](docs/asetukset.md) | Ympäristömuuttujat ja niiden arvot. |
| [docs/ui.md](docs/ui.md) | Sivut, navigaatio, kielet, ulkoasu ja sähköpostit. |
| [docs/adr/](docs/adr/) | Arkkitehtuuripäätökset ja perustelut. |
| [Kuvia/](Kuvia/) | Asiakkaan alkuperäiset kuvat (logo, auto, kuljettaja). |

## Mistä tietää, että järjestelmä toimii

Toimivuus todistetaan neljällä tavalla. Kolme ensimmäistä ovat automaattisia ja ajetaan ennen jokaista committia; neljäs tehdään ennen julkaisua ja jokaisen tuotantoon viennin jälkeen.

### 1. Speksien kriteerit automaattisina testeinä

Jokainen speksin kriteeri (A = onnistuu, H = hylätään) on testi. Speksi on valmis, kun sen kaikki kriteerit menevät läpi. Testit ovat kolmella tasolla ([arkkitehtuuri.md](docs/arkkitehtuuri.md), Testit):

| Taso | Mitä todistaa | Esimerkki | Tarvitsee |
|---|---|---|---|
| Domain | Säännöt, jotka koskevat yhtä oliota | Vuoro, jonka loppu on ennen alkua, hylätään (V1) | Ei mitään: ei tietokantaa, ei palvelinta |
| Use case | Säännöt, jotka tarvitsevat muuta dataa | Samaa autoa ei saa kahteen päällekkäiseen vuoroon (V2) | Muistissa pidetyt fake-repositoriot ja kiinteä kello |
| API | Speksin kriteerit HTTP:llä sellaisenaan | `POST /api/shifts` päällekkäisellä vuorolla → 409 `VEHICLE_ON_SHIFT` | PostgreSQL-testikanta `taksimikkeli_test` |

Lisäksi erityistestit: kaksi samanaikaista pyyntöä (päällekkäiset vuorot, tokenin uusinta, kyytitilauksen päätös), tietosuoja (vastauksissa ei ole salasanan tiivisteitä, tokeneita eikä tilaajan tietoja julkisesti), kello (aika ei tule koneen kellosta) ja arkkitehtuuri (Domain ei importtaa Prismaa eikä Expressiä).

### 2. Frontendin testit

Komponenttitason testit ilman selainta ja ilman backendia ([arkkitehtuuri.md](docs/arkkitehtuuri.md), Frontendin testit): palvelimella piirretty HTML sisältää otsikon, kuvauksen, H1:n ja kieliversiot; jokaisella sivulla on lataus-, tyhjä- ja virhetila; käännöstiedostoissa on samat avaimet; salasana lähtee tiivisteenä; tilastoja ei ladata ennen suostumusta.

### 3. Laatu

```
cd server && npm run build && npm run lint && npm test
cd web    && npm run build && npm run lint && npm run typecheck && npm test
```

Kaikkien pitää mennä läpi ilman virheitä. Väärän suunnan import (esim. Domain → Prisma) kaataa `lint`:n.

### 4. Käsin tehtävä hyväksymistestaus

Automaattiset testit eivät avaa oikeaa selainta (ei Playwrightia, [arkkitehtuuri.md](docs/arkkitehtuuri.md) Ei-tavoitteet), eivätkä ne lähetä oikeaa sähköpostia. Siksi ennen julkaisua käydään käsin läpi:

| # | Testi | Odotettu tulos | Speksi |
|---|---|---|---|
| 1 | Avaa etusivu puhelimella ja tietokoneella, vaihda kieli EN:ksi | Osiot oikeassa järjestyksessä, kieli vaihtuu, osoite alkaa `/en` | 010 |
| 2 | Paina soittopainiketta puhelimella | Puhelu alkaa numeroon 040 511 8663 | 010 A2 |
| 3 | Kirjaudu SuperAdminina, lisää työntekijä, kirjaudu ulos ja sisään työntekijänä | Työntekijä näkee kalenterin, ei käyttäjien hallintaa | 001, 003 |
| 4 | Lisää vuoro, yritä lisätä päällekkäinen | Toinen hylätään selkeällä viestillä | 005 |
| 5 | Kirjoita blogipostaus kuvalla, avaa se julkisella puolella | Postaus näkyy, kuvan osoite on postauksen nimen mukainen (`/kuvat/blogi/…webp`) | 006 |
| 6 | Lähetä kyytitilaus lomakkeelta | Kuittaus sivulla; SuperAdminit saavat sähköpostin ilman tilaajan tietoja | 009 |
| 7 | Avaa sähköpostin "Avaa tilaus" -linkki ja hyväksy viestillä | Tilaaja saa vahvistuksen lomakkeen kielellä, vastaus menee osoitteeseen mikko@taksimikkeli.com | 009 |
| 8 | Hylkää evästeet, avaa selaimen kehitystyökalujen verkko-välilehti | Googleen ei lähde pyyntöjä | 010 A12 |
| 9 | Hyväksy evästeet | Google Analyticsin reaaliaikanäkymässä näkyy käynti | 010 A11 |
| 10 | Katso sivun lähdekoodi (`view-source:`) palvelun sivulla | Palvelun teksti, H1, otsikko, kuvaus ja `hreflang` ovat HTML:ssä | ADR 0001 |

Hakukonenäkyvyys tarkistetaan julkaisun jälkeen Googlen työkaluilla: Rich Results Test (yrityksen tiedot, JSON-LD), PageSpeed Insights (nopeus ja saavutettavuus puhelimella) ja Search Console (sivukartta `https://taksimikkeli.com/sitemap.xml` ja indeksointi).

### Tuotannon savutesti

Jokaisen tuotantoon viennin jälkeen:

```
curl -sI https://taksimikkeli.com/                 →  200, HTML
curl -s  https://taksimikkeli.com/api/settings     →  JSON-asetukset
curl -sI https://taksimikkeli.com/hinnasto         →  404
curl -s  https://taksimikkeli.com/sitemap.xml      →  palvelut ja blogipostaukset
```

Lisäksi kirjautuminen ja yksi testikyytitilaus omalla sähköpostilla, joka hylätään heti.

## Käynnistys kehityksessä

Backend toimii näin nyt. Kansion `web/` komennot toimivat, kun sen koodi on kirjoitettu.

### Tarvitaan

- Node LTS (versio kiinnitetään tiedostoon `.nvmrc`).
- PostgreSQL 16 tai uudempi paikallisesti. Kaksi tietokantaa: `taksimikkeli` ja `taksimikkeli_test` (A83). Migraatio luo laajennuksen `btree_gist`, jota päällekkäisten vuorojen esto tarvitsee (V2, V3); jos tietokantakäyttäjällä ei ole oikeutta luoda laajennuksia, luo se kerran pääkäyttäjänä: `CREATE EXTENSION btree_gist;`.

### Asetukset

Kopioi `server/.env.example` nimelle `server/.env` ja `web/.env.example` nimelle `web/.env`, ja täytä arvot. API-testejä varten tee lisäksi `server/.env.test`, jossa on vain `DATABASE_URL` testikantaan `taksimikkeli_test` ([docs/asetukset.md](docs/asetukset.md)). Kehityksessä `EMAIL_MODE=console`, jolloin sähköpostit tulostuvat API:n konsoliin eikä SMTP-palvelinta tarvita. `.env` ei koskaan mene gitiin.

### Ensimmäinen käynnistys

```
cd server
npm install
npx prisma migrate dev          # luo taulut ja generoi Prisma-clientin (npm run db:generate)
npm run db:migrate:test         # samat taulut testikantaan (.env.test)
npx prisma db seed              # luo autot ja palvelut (004 O1, 007 O9), ei käyttäjiä
npm run create-superadmin       # kysyy nimen, sähköpostin ja salasanan (001 O10); aja kahdesti
npm run dev                     # API osoitteessa http://localhost:3001

cd web                          # toisessa terminaalissa
npm install
npm run dev                     # sivusto osoitteessa http://localhost:5173
```

Viten kehityspalvelin välittää polut `/api` ja `/kuvat` API:lle, joten selaimessa kaikki on samassa osoitteessa kuten tuotannossa ([ADR 0002](docs/adr/0002-tokenien-sailytys.md)).

### Muut komennot

| Komento (`server/`) | Mitä tekee |
|---|---|
| `npm run create-superadmin` | Luo yhden SuperAdminin (K7) |
| `npm run reset-superadmin-password` | Vaihtaa unohtuneen SuperAdminin salasanan ja poistaa kirjautumisen eston (K11) |
| `npm run purge:ride-orders` | Poistaa yli kuukauden vanhat kyytitilaukset (R10) |
| `npm run test:domain` | Vain Domain-testit, alle 2 sekunnissa |
| `npx vitest spec009` | Yhden speksin kriteerit |

## Käyttöönotto tuotannossa

Yksi Linux-virtuaalipalvelin EU:ssa (A82). Ei Dockeria eikä CI:tä.

```
selain ── HTTPS ──▶ nginx ─┬─ /api, /kuvat ──▶ API (Node, portti 3001) ──▶ PostgreSQL
                           └─ muu ───────────▶ frontend (Node, portti 3000) ──▶ API
```

1. Asenna Node, PostgreSQL ja nginx. HTTPS-varmenne Let's Encryptillä (`certbot`).
2. Luo tietokanta ja käyttäjä. Luo `btree_gist` pääkäyttäjänä, jos migraatio ei voi.
3. Kopioi koodi palvelimelle, aja `npm ci` ja `npm run build` molemmissa kansioissa.
4. Kirjoita `server/.env` ja `web/.env` tuotannon arvoilla: `NODE_ENV=production`, `EMAIL_MODE=smtp`, SMTP-tunnukset, vähintään 32-tavuinen satunnainen `JWT_SECRET`, `PUBLIC_SITE_URL=https://taksimikkeli.com`, `TRUST_PROXY=true` ja `GA_MEASUREMENT_ID`. Tiedostojen oikeudet `600`. Käynnistys epäonnistuu, jos pakollinen arvo puuttuu tai sähköposti on konsolitilassa ([asetukset.md](docs/asetukset.md)).
5. `npx prisma migrate deploy`, `npx prisma db seed` ja `npm run create-superadmin` kahdesti (Mikko ja toinen SuperAdmin).
6. Kaksi systemd-palvelua, API ja frontend, jotka lukevat omat `.env`-tiedostonsa ja käynnistyvät uudelleen kaatuessaan.
7. Cron-rivi kyytitilausten poistolle kerran vuorokaudessa (A81, A93, [009](docs/specs/009-kyytitilaus.md) O11):

   ```
   0 3 * * *  cd /srv/taksimikkeli/server && npm run purge:ride-orders >> /var/log/taksimikkeli/purge.log 2>&1
   ```

8. Varmuuskopio tietokannasta ja kansiosta `uploads/` kerran vuorokaudessa koneen ulkopuolelle. Varmuuskopiossa on henkilötietoja, joten se salataan.
9. Aja savutesti (yllä).

### nginx

- `client_max_body_size 16m;`: nginxin oletus (1 MB) hylkäisi puhelimen kuvan (enintään 15 MB, B2, A104) ennen kuin pyyntö pääsee API:lle.
- `proxy_set_header X-Forwarded-For` ja `X-Forwarded-Proto`, jotta API näkee tilaajan oikean IP-osoitteen (R5, R6) ja tietää yhteyden olevan HTTPS.
- HTTP ohjataan HTTPS:ään.

**Tietoturvaotsikot** ([ADR 0002](docs/adr/0002-tokenien-sailytys.md), Mitä tämä ei ratkaise):

| Otsikko | Arvo | Miksi |
|---|---|---|
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | Selain käyttää aina HTTPS:ää; refresh-eväste ei vuoda salaamattomana. |
| `X-Content-Type-Options` | `nosniff` | Ladattua kuvaa ei tulkita skriptiksi. |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Hallintasivujen osoitteet eivät vuoda muille sivustoille. |
| `Content-Security-Policy` | `default-src 'self'`, skriptit omalta palvelimelta ja Googlen tilastopalvelusta, `frame-ancestors 'none'` | Rajoittaa XSS:n vaikutusta. React Routerin palvelinpiirto lisää sivuun omia inline-skriptejä, joten tarkka arvo (nonce) päätetään toteutuksessa ja testataan selaimen konsolista. |

## Avoimet asiat

- Asiakkaan vahvistamattomat oletukset on koottu tiedostoon [docs/specs.md](docs/specs.md).
- Asiakkaalta pyydetään isommat alkuperäiset kuvat (A99, [docs/ui.md](docs/ui.md)).
- Tietosuojaselosteen kirjoittaa asiakas. Siinä on mainittava Google Analytics (A80).
