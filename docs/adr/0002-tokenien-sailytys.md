# ADR 0002 – Tokenien säilytys selaimessa

Tila: hyväksytty
Päivämäärä: 2026-12-23

## Konteksti

Tilaus edellyttää JWT:tä, access-tokenia ja refresh-tokenia ([Tilaus.md](../Tilaus.md)). Säännöt ovat [Domain.md](../Domain.md):ssä: access-token on voimassa 15 min (J3), refresh-token 7 päivää ja tallennetaan palvelimelle vain tiivisteenä (J5), refresh-token on kertakäyttöinen (J6), ja korvatun tokenin uudelleenkäyttö mitätöi käyttäjän kaikki tokenit (J7). Speksi [002](../specs/002-tokenit-ja-uloskirjautuminen.md) jätti auki, missä selain säilyttää tokenit (vastaus A84, [arkkitehtuuri.md](../arkkitehtuuri.md)).

Uhkat:

- **XSS:** jos sivulle päätyy vierasta JavaScriptiä, se voi lukea kaiken, mitä JavaScript näkee (`localStorage`, muuttujat).
- **CSRF:** toinen sivusto saa kävijän selaimen lähettämään pyynnön, johon selain liittää evästeet automaattisesti.

Frontend ja API ovat tuotannossa samassa osoitteessa: nginx ohjaa polun `/api` API:lle ja muut frontendille ([arkkitehtuuri.md](../arkkitehtuuri.md), A82). Kehityksessä Viten kehityspalvelin välittää `/api`-pyynnöt API:lle.

## Vaihtoehdot

### A. Molemmat tokenit `localStorage`:ssa
Yksinkertaisin. Tokenit säilyvät sivun uudelleenlatauksen yli. XSS voi varastaa molemmat, ja varastettu refresh-token antaa pääsyn 7 päiväksi.

### B. Molemmat tokenit httpOnly-evästeissä
JavaScript ei näe kumpaakaan. Selain liittää evästeet jokaiseen pyyntöön, joten jokainen tilaa muuttava pyyntö tarvitsee CSRF-suojan.

### C. Access-token muistissa, refresh-token httpOnly-evästeessä
Access-token on vain JavaScriptin muuttujassa ja kulkee otsikossa `Authorization: Bearer`. Refresh-token on evästeessä, jonka selain lähettää vain osoitteeseen `/api/auth`.

## Päätös

Valitaan **C**.

- Refresh-token on evästeessä `refreshToken`: `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/auth`, voimassa 7 päivää ([rajapinta.md](../rajapinta.md)). Sitä ei palauteta koskaan vastauksen rungossa.
- Access-token palautetaan kirjautumisen ja uusimisen vastauksessa, ja frontend pitää sen vain muistissa (`SessionContext`). Sitä ei tallenneta `localStorage`en eikä `sessionStorage`en (frontendin kielto 3).
- Sivun uudelleenlatauksen jälkeen frontend hakee uuden access-tokenin kutsulla `POST /api/auth/refresh`, jonka mukana selain lähettää evästeen.
- Frontend tekee vain yhden uusimisen kerrallaan, myös välilehtien välillä (selaimen Web Locks API), jotta kaksi välilehteä ei käytä samaa refresh-tokenia ja laukaise J7:ää (vastaus A25).

## Seuraukset

**Hyvät**
- XSS ei voi varastaa refresh-tokenia, koska JavaScript ei näe sitä. Pahimmillaan hyökkääjä saa access-tokenin, joka vanhenee 15 minuutissa (J3).
- CSRF-suojaa ei tarvita tavallisille API-kutsuille, koska access-token kulkee otsikossa, jota selain ei liitä automaattisesti. Refresh-evästeen suojaavat `SameSite=Strict` ja polku `/api/auth`: toinen sivusto ei saa selainta lähettämään sitä, eikä eväste kulje muihin pyyntöihin.
- CORS-asetuksia ei tarvita, koska frontend ja API ovat samassa osoitteessa.
- Uloskirjautuminen ja salasanan vaihto mitätöivät refresh-tokenin palvelimella heti (J8, J9), ja frontend unohtaa access-tokenin.

**Huonot**
- Sivun jokainen uudelleenlataus tekee yhden ylimääräisen uusimiskutsun ennen ensimmäistä hallinnan pyyntöä.
- Frontendin palvelinpiirto ei näe access-tokenia, joten hallintasivut piirretään selaimessa (`clientLoader`). Tämä sopii, koska hallinnan ei tarvitse näkyä hakukoneille ([ADR 0001](0001-palvelinpiirto.md)).
- Access-tokenia ei voi mitätöidä ennen vanhenemista (002 O5). Poistetun käyttäjän pääsy katkeaa silti heti, koska käyttäjä ja rooli tarkistetaan tietokannasta jokaisella pyynnöllä (J4).
- `Secure`-eväste vaatii HTTPS:n. `Secure`-lippu asetetaan, kun `PUBLIC_SITE_URL` alkaa `https://` (tuotannossa aina); kehityksessä osoitteessa `http://localhost` lippua ei aseteta ([asetukset.md](../asetukset.md)).
- Välilehtien välinen lukitus on frontendin vastuulla. Jos se pettää, käyttäjä kirjautuu ulos kaikkialta (J7). Tämä on turvallinen suunta.

**Miksi ei A:** varastettu refresh-token antaisi hyökkääjälle pääsyn viikoksi, ja sisältö on tekstiä, mutta XSS-virhe voi silti tulla esimerkiksi riippuvuudesta.

**Miksi ei B:** jokainen tilaa muuttava pyyntö tarvitsisi CSRF-tokenin tai muun suojan, ja access-tokenin evästettä olisi hallittava kahdessa paikassa (API ja palvelinpiirto). Hyöty C:hen verrattuna on pieni, koska access-token on lyhytikäinen.

## Mitä tämä ei ratkaise

- Tietoturvaotsikoita (Content-Security-Policy, HSTS). Ne asetetaan nginxissä käyttöönotossa (README.md).
- JWT-allekirjoituksen avainta ja algoritmia: [asetukset.md](../asetukset.md) (`JWT_SECRET`, HS256).
- Kirjautumisen estoa väärien yritysten jälkeen (J2).
