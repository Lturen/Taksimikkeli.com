# Havainnot

Tilauksen ([Tilaus.md](Tilaus.md)) tarkennukset ja huomiot. Tilaus pysyy sellaisenaan; tulkinnat ja avoimet asiat kirjataan tänne.

## Tarkennukset tilauksen sanoihin

- "jwb" tarkoittaa **JWT**:tä (JSON Web Token). Kirjautuminen käyttää lyhytikäistä access-tokenia ja pitkäikäistä refresh-tokenia.
- Autot ovat **Mercedes-Benz E-sarja** ja **Volkswagen Caddy Maxi**.
- "Työnantaja" on järjestelmässä rooli **SuperAdmin**, "työntekijä" ja "kuljettaja" ovat sama rooli **Kuljettaja**.
- Salasanaa ei tallenneta sellaisenaan, vaan tiivisteenä (esim. bcrypt tai argon2).

## Havainnot

- Yrityksellä on kaksi autoa, joten samaan aikaan voi olla enintään kaksi ajossa olevaa vuoroa, jos vuoro sidotaan autoon.
- Sivustolla on kaksi puolta: **julkinen** (palvelut, autot, blogi) ja **kirjautunut** (kalenteri, blogin kirjoittaminen, työntekijöiden hallinta).
- Blogin kuva on valinnainen, teksti pakollinen.
- Itserekisteröitymistä ei ole: käyttäjät syntyvät vain SuperAdminin lisääminä. Ensimmäinen SuperAdmin pitää siis luoda asetuksista tai seed-skriptillä.
- Tekniikka on eri kuin Pelihuoneessa (Node + Express + Prisma + PostgreSQL C#:n sijaan), mutta kerrosjako (domain, sovellus, infrastruktuuri, API) pidetään samana.

## Avoimet kysymykset asiakkaalle

Siirretään tiedostoon `specs.md`, kun se tehdään, ja merkitään oletus, jolla edetään siihen asti.

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A1 | Kirjaudutaanko käyttäjätunnuksella vai sähköpostilla? | Sähköposti toimii käyttäjätunnuksena. | Sähköpostilla  |
| A2 | Merkitäänkö vuoroon auto? | Kyllä; samaa autoa ei voi olla kahdessa päällekkäisessä vuorossa. | Merkitään auto vuoroon |
| A3 | Kuka luo ja muokkaa vuoroja? Näkevätkö kuljettajat toistensa vuorot? | SuperAdmin luo ja muokkaa; kaikki kirjautuneet näkevät kaikki vuorot. | Superadmin luo ja muokkaa vuoroja, kuljettajat näkevät toistensa vuorot |
| A4 | Onko blogi julkinen? Saako kirjoittaja muokata ja poistaa omansa? Voiko SuperAdmin poistaa minkä tahansa? | Julkinen lukea; kirjoittaja muokkaa ja poistaa omansa; SuperAdmin voi poistaa kaikki. | Julkinen lukea, kirjoittaja voi muokata ja poistaa tekemänsä blogin, superadmin voi poistaa kaikki. |
| A5 | Pitääkö SuperAdminin asettama salasana vaihtaa ensimmäisellä kirjautumisella? | Kyllä. | Ei |
| A6 | Voiko työntekijän poistaa tai lukita? Mitä hänen postauksilleen ja vuoroilleen tapahtuu? | Lukitaan (ei poisteta); postaukset ja menneet vuorot säilyvät. | Superadmin voi poistaa työntekijöitä, työntekijän blogaukset eivät poistu, jos hänet poistetetaan järjestelästä. |
| A7 | Missä kuvat säilytetään, mikä on kokoraja ja sallitut tyypit? | Palvelimen levy, max 5 MB, JPEG/PNG/WebP. | Oletus käy |
| A8 | Mitä julkisella sivulla on palveluiden lisäksi (yhteystiedot, hinnat, tilauslomake)? | Palvelut, autot ja yhteystiedot; ei hintoja eikä tilauslomaketta. | Oletus käy, lisätään tilaus lomake |
| A9 | Sivuston kieli? | Suomi. | Sivuston kieli on Suomi, mutta voidaan vaihtaa englanniksi. |
| A10 | Mitä poistetun työntekijän tuleville vuoroille tapahtuu? | Tulevat vuorot poistetaan; menneet vuorot ja blogaukset säilyvät (käyttäjä merkitään poistetuksi, rivi jää tietokantaan). | Tulevat vuorot poistetaan |
| A11 | Mitä kenttiä tilauslomakkeella on? | Nimi, puhelinnumero, nouto-osoite, määränpää, päivä ja kellonaika, henkilömäärä, toivottu auto (ei pakollinen), lisätiedot. | Oletus käy, toive että tallennetaan ip osoite, mistä pyyntö tulee. |
| A12 | Kuka näkee tilaukset ja tuleeko niistä ilmoitus? | Tilaukset tallennetaan tietokantaan; SuperAdmin ja kuljettajat näkevät ne sovelluksessa; sähköposti-ilmoitus SuperAdminille. | Oletus käy |
| A13 | Voiko käyttäjä vaihtaa salasanansa itse? Voiko SuperAdmin asettaa uuden salasanan työntekijälle? | Kyllä molempiin. | Kyllä, muttei pakoteta vaihtamaan kun kirjautuu ensimmäisen kerran |

## Asiakkaan lisäykset

- Salasana tiivistetään myös frontissa ennen lähetystä. Backend tiivistää saamansa arvon vielä kerran (bcrypt), jotta frontin tiiviste ei toimi salasanana tietokantavuodon jälkeen.
- Julkisella etusivulla on **ajankohtaiset ilmoitukset**, joita SuperAdmin lisää, muokkaa ja poistaa.
- SuperAdmin voi lisätä, muokata ja poistaa **palveluita** julkisen sivun palvelut-osioon.
- Frontend on myös tavallinen **verkkosivusto**: kävijä tutustuu yrityksen palveluihin ja lukee blogia kirjautumatta (speksit 006, 007 ja 010).
- Muistiinpanon enimmäispituus on 2500 merkkiä (M1). Sen **tekstilaatikko on valmiiksi iso**, eikä se vasta kasva syötteen mukaan (viedään tiedostoon ui.md).
- SuperAdmin voi vaihtaa oman sähköpostinsa (K13).
- Kyytitilauksesta lähtee sähköposti **vain SuperAdmineille**, ei vuorossa olevalle kuljettajalle, ja tilaus tallentuu järjestelmään (R7). Vain SuperAdmin näkee tilaukset (R8), mikä korvaa vastauksen A12 kuljettajien osalta. Muutettu 2026-12-18. Kysymykset A38–A44 ja A55 ovat Domain.md:ssä.
- **SuperAdmin hyväksyy tai hylkää** tilauksen järjestelmässä, ja tilaajalle lähtee kummastakin sähköposti (R11–R13). SuperAdmin voi lisätä siihen oman viestin, esimerkiksi hinnan tai hylkäyksen syyn (R14). Asiakas käyttää tilauksesta myös sanoja "yhteydenotto" ja "tarjous". Lomakkeelle tarvitaan siksi tilaajan sähköposti.
- Tietosuojaselosteen kirjoittajalle: kyytitilauksesta tallennetaan myös IP-osoite ja laite, ja ne menevät SuperAdminien sähköpostiin. Selosteessa on kerrottava, mitä tietoja kerätään, vaikka niitä ei mainita lomakkeen valintaruudussa (A14).
- Blogipostausta ei tarvitse julkaista omalla nimellä: oletuksena näkyy yrityksen nimi (B10).
- Palvelut alussa: nykyisen sivuston kuusi palvelua (perus taksipalvelu, Kela-kyydit, ennakkovaraukset, pitkät matkat, yritysasiakkaat ja perhekuljetukset; A56). Lentokenttä- ja sote-kyydit jäävät pois (A62, korvaa A52:n). Uusi palvelu saa automaattisesti **oman sivun, navigaatiolinkin ja H1-otsikon** hakukonenäkyvyyttä varten (P6–P8). Linkit ovat Palvelut-valikon alla (A53).
- **Kela- ja sote-kyydit tilataan aina tilauskeskuksen kautta**, ei sivuston lomakkeella (A54). Kyytitilauslomakkeella kerrotaan tästä kävijälle (viedään speksiin 009).
- Asiakkaan nykyinen sivusto on uuden sivuston sisällön lähde ([Nykyinen-sivusto.md](Nykyinen-sivusto.md)). Ulkoasua ja koodia ei kopioida.
- Jokaisella autolla on **autonumero**, joka näkyy aina kaluston kortissa (A57, A63, C7). Kortissa ei näy rekisterinumeroa eikä tilaa (A64).
- Etusivulla on **kuljettajan esittely** (yrittäjä itse; A58) ja **Usein kysyttyä** -osio (A59). Molemmat ovat kiinteää tekstiä (UI), eivät SuperAdminin hallittavaa dataa. Viedään speksiin 010 ja ui.md:hen.
- Sivustolla on **evästeruutu** (A60): välttämättömät evästeet ovat aina päällä, ja kävijätilastot otetaan käyttöön vain suostumuksella. Markkinointievästeitä ei ole (A65). Viedään speksiin 010; tilastotyökalu valitaan arkkitehtuuri.md:ssä.
- Puhelintilaus pysyy pääkanavana lomakkeen rinnalla, ja navigaatiossa on soittopainike (A61). Viedään ui.md:hen.
- Hakukonenäkyvyys: pelkkä selaimessa piirtyvä React-sivu (Vite) on hakukoneille huonompi kuin palvelimelta valmiina tuleva HTML. Ratkaisu valitaan arkkitehtuuri.md:ssä ja kirjataan adr/-kansioon.
- **Hakukoneoptimointi edellä** (A79, 2026-12-23): julkiset sivut piirretään palvelimella, ja SuperAdminin lisäämien sisältöjen kuvat nimetään sisällön mukaan (B11). Blogipostauksella on oma osoite (B12). Ratkaisu: [arkkitehtuuri.md](arkkitehtuuri.md).
- Kävijätilastot kerätään **Google Analytics 4**:llä vain suostumuksella (A80). Tietosuojaselosteen kirjoittajalle: selosteessa on kerrottava, että kävijätiedot siirtyvät Googlelle, jos kävijä hyväksyy tilastot.
- **Ulkoasu nykyisen sivuston pohjalta** (A97–A99, 2026-12-23): värit ja fontit otetaan nykyiseltä sivustolta (tumma yönsininen `#071923` ja sininen `#0196CE`, Montserrat ja Alata), ei keltaista. Ylänavigaatiossa on VO-LA Vernerin logo, ja etusivun kuvat ovat kansiossa Kuvia/. Tämä muuttaa Nykyinen-sivusto.md:n linjausta, ettei ulkoasua oteta. Mercedeksen tähteä ei käytetä faviconina (tavaramerkki, A103).
