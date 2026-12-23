# 007 – Palvelut

Lähteet: [Tilaus.md](../Tilaus.md), [Havainnot.md](../Havainnot.md), [Domain.md](../Domain.md), [Nykyinen-sivusto.md](../Nykyinen-sivusto.md) (alkutilanteen palvelut, vastaukset A56, A57 ja A62). Kuvat: [006](006-blogi.md). Hakukonenäkyvyys: [arkkitehtuuri.md](../arkkitehtuuri.md) (vastaukset A79 ja A88–A90). Julkinen sivusto: [010](010-julkinen-sivusto-ja-kieli.md).

Tilaus: "verkkosivusto, jossa kerrotaan yrityksen tarjoamista palveluista."

Merkinnät: pelkkä A1, A2… on hyväksymiskriteeri. Asiakkaan vastaukseen viitataan muodossa "vastaus A1".

## Tavoite

SuperAdmin kertoo sivuston kävijöille, mitä palveluita yritys tarjoaa, esim. lentokenttäkyydit. Hän voi muuttaa palveluita itse ilman ohjelmoijaa. Jokaisella palvelulla on oma sivu ja linkki navigaation Palvelut-valikossa, jotta palvelu löytyy hakukoneesta. Palvelu kirjoitetaan suomeksi ja halutessa englanniksi, ja siinä voi olla kuva.

## Oletukset

| # | Oletus | Tila |
|---|---|---|
| O1 | Uusi palvelu tulee listan viimeiseksi ja on heti näkyvissä. Lomakkeella sen voi tallentaa myös piilotettuna. | Päätetty |
| O2 | SuperAdmin muuttaa järjestystä siirtämällä palveluita listalla. Hän ei syötä järjestysnumeroita käsin. | Päätetty |
| O3 | Poisto on lopullinen. Jos palvelun haluaa myöhemmin takaisin, se piilotetaan. | Päätetty |
| O4 | Englanninkielisen otsikon ja kuvauksen voi antaa toisistaan riippumatta. Puuttuvan tilalla näytetään suomenkielinen. | Vahvistettu (vastaus A19, `LocalizedText`) |
| O5 | Palvelulla ei ole hintaa. | Vahvistettu (vastaukset A8 ja A20) |
| O6 | Kuvan kuvaustekstin voi antaa suomeksi ja englanniksi. | Päätetty |
| O7 | Palveluiden hallintalista näkyy vain SuperAdminille. Työntekijät näkevät palvelut sivustolla kuten kävijät. | Päätetty |
| O8 | Tekstien alusta ja lopusta poistetaan välilyönnit. Pelkistä välilyönneistä koostuva englanninkielinen teksti tulkitaan puuttuvaksi. | Päätetty |
| O9 | Seed luo asiakkaan nykyisen sivuston kuusi palvelua tässä järjestyksessä: Perus taksipalvelu, Kela-kyydit, Ennakkovaraukset, Pitkät matkat, Yritysasiakkaat ja Perhekuljetukset. Luonnostekstit kirjoitetaan nykyisen sivun pohjalta omin sanoin, ja palvelut ovat **piilotettuina**. SuperAdmin tarkistaa tekstit ja tuo palvelut näkyviin. Uusi ajo ei luo niitä uudelleen eikä muuta niitä. Lentokenttä- ja sote-kyytejä ei luoda; SuperAdmin voi lisätä ne myöhemmin. | Palvelut vahvistettu (vastaukset A56 ja A62, korvaavat A52:n), piilotus päätetty |
| O10 | Palvelun sivun osoite pysyy samana, vaikka otsikkoa muokataan (P7). | Päätetty |
| O11 | Palveluiden linkit ovat navigaatiossa Palvelut-valikon alla. | Vahvistettu (vastaus A53) |
| O12 | Kela- ja sote-kyydit tilataan aina tilauskeskuksen kautta, ei sivuston lomakkeella. Kela-kyytien luonnostekstissä on tästä ohje: Kelan tilausnumero 0800 415 700 (maksuton) ja autonumero 12944. | Vahvistettu (vastaukset A54 ja A57) |

## Käyttäjätarinat

- Kävijänä haluan nähdä yrityksen palvelut, jotta tiedän, saanko tarvitsemani kyydin.
- Englanninkielisenä kävijänä haluan lukea palveluista englanniksi.
- SuperAdminina haluan lisätä ja muokata palveluita itse, jotta sivusto pysyy ajan tasalla.
- Kävijänä haluan löytää palvelun hakukoneella ja päästä suoraan sen sivulle.
- SuperAdminina haluan piilottaa kausipalvelun, jotta voin palauttaa sen ensi vuonna.

## Hyväksymiskriteerit

### Onnistuneet tilanteet

**A1. Palvelun lisääminen**
- Given käyttäjä on SuperAdmin, ja palveluita on kaksi
- When hän lisää palvelun "Lentokenttäkyydit" kuvauksella, ilman kuvaa ja englanninkielisiä tekstejä
- Then palvelu näkyy palveluissa ja navigaation Palvelut-valikossa kolmantena, ja sillä on oma sivu (P1, P2, P3, P6, O1, O11)

**A2. Palvelu kahdella kielellä**
- Given palvelulla on suomen- ja englanninkieliset tekstit
- When kävijä vaihtaa sivuston kielen englanniksi
- Then palvelun otsikko ja kuvaus näkyvät englanniksi (P1)

**A3. Englanninkielinen teksti puuttuu**
- Given palvelulla on englanninkielinen otsikko mutta ei englanninkielistä kuvausta
- When kävijä lukee sitä englanniksi
- Then otsikko näkyy englanniksi ja kuvaus suomeksi (P1, O4)

**A4. Palvelun kuva**
- Given käyttäjä on SuperAdmin
- When hän lisää palveluun 3 MB:n kuvan
- Then kuva näkyy palvelussa ilman sijaintitietoja ja muita piilotietoja (P5, B2, B8)

**A5. Kuvan vaihto tai poisto**
- Given palvelulla on kuva
- When SuperAdmin vaihtaa tai poistaa kuvan
- Then vanha kuvatiedosto poistuu levyltä (P5, B7)

**A6. Piilottaminen ja palauttaminen**
- Given palvelu "Joulukyydit" on näkyvissä toisena
- When SuperAdmin piilottaa sen ja palauttaa sen myöhemmin
- Then piilotettuna se ei näy sivustolla eikä navigaatiossa, mutta on hallintalistalla, ja palautettuna se on taas omalla paikallaan (P2, P3)

**A7. Järjestyksen muuttaminen**
- Given palvelut ovat järjestyksessä A, B, C
- When SuperAdmin siirtää C:n ensimmäiseksi
- Then sivustolla järjestys on C, A, B (P2, P3, O2)

**A8. Palvelun muokkaus**
- Given palvelu on olemassa
- When SuperAdmin muuttaa sen kuvausta mutta ei otsikkoa
- Then kuvaus muuttuu, eikä palvelun oma otsikko aiheuta virhettä (P2, P4)

**A9. Palvelun poisto**
- Given palvelulla on kuva
- When SuperAdmin poistaa palvelun
- Then palvelu poistuu sivustolta ja hallintalistalta, kuvatiedosto poistuu levyltä, ja muiden järjestys säilyy (P2, P5, B7, O3)

**A10. Ei palveluita**
- Given yhtään palvelua ei ole näkyvissä
- When kävijä avaa palvelut
- Then hän näkee tekstin, että palvelut päivitetään pian (P3)

**A11. Raja-arvot**
- Given SuperAdmin lisää palvelun
- When otsikot ovat 1 tai 100 merkkiä ja kuvaukset 1 tai 2000 merkkiä
- Then palvelu luodaan (P1)

**A12. HTML näkyy tekstinä**
- Given käyttäjä on SuperAdmin
- When hän kirjoittaa kuvaukseen `<b>Edullinen</b>`
- Then teksti näkyy sivustolla sellaisenaan (P1)

**A13. Palvelun oma sivu**
- Given palvelu "Lentokenttäkyydit" on näkyvissä
- When kävijä avaa sen navigaatiosta tai suoralla osoitteella, joka päättyy `lentokenttakyydit`
- Then sivun ainoa H1-otsikko on "Lentokenttäkyydit", ja sivulla ovat kuvaus ja kuva (P6, P7)

**A14. Hakukoneen tiedot**
- Given palvelulla on suomen- ja englanninkieliset tekstit
- When hakukone lukee palvelun sivun suomeksi ja englanniksi
- Then kummallakin kielellä on oma selaimen otsikko, hakutuloksen kuvaus ja H1 (P6, P8)

**A15. Osoite ei muutu**
- Given palvelun "Lentokenttäkyydit" osoite päättyy `lentokenttakyydit`
- When SuperAdmin muuttaa otsikoksi "Kyydit lentokentälle"
- Then H1 ja navigaatiolinkin teksti muuttuvat, mutta osoite pysyy samana (P6, P7, O10)

**A16. Sama osoitetunnus**
- Given palvelu "Kela-kyydit" on olemassa
- When SuperAdmin lisää palvelun "Kela kyydit"
- Then palvelu luodaan, ja sen osoite päättyy `kela-kyydit-2` (P4, P7)

**A17. Alkutilanne**
- Given tietokannassa ei ole palveluita
- When seed ajetaan kaksi kertaa
- Then Perus taksipalvelu, Kela-kyydit, Ennakkovaraukset, Pitkät matkat, Yritysasiakkaat ja Perhekuljetukset ovat hallintalistalla tässä järjestyksessä, kukin kerran ja piilotettuina, ja Kela-kyytien kuvauksessa ovat Kelan tilausnumero 0800 415 700 ja autonumero 12944 (P3, O9, O12)

**A18. Kuva nimetään palvelun mukaan**
- Given palvelun "Kela-kyydit" osoite päättyy `kela-kyydit`
- When SuperAdmin lisää palveluun kuvan `DSC00123.png`
- Then kuvan osoite on `/kuvat/palvelut/kela-kyydit.webp`, ja kuva on WebP-muodossa (B8, B11, P5)

**A19. Vaihdettu kuva saa uuden nimen, otsikon muutos ei**
- Given palvelun kuva on `kela-kyydit.webp`
- When SuperAdmin muuttaa otsikoksi "Kela-taksi Mikkeli" ja vaihtaa kuvan
- Then uuden kuvan nimi on `kela-kyydit-2.webp`, koska osoitetunnus ei muutu (P7), ja vanha tiedosto poistuu levyltä (B7, B11)

### Hylkäykset

Hylkäys ei muuta palvelua eikä jätä levylle uutta kuvatiedostoa.

| # | Given | When | Then | Sääntö |
|---|---|---|---|---|
| H1 | Käyttäjä on Admin | yrittää avata hallintalistan tai lisätä, muokata, piilottaa, siirtää tai poistaa palvelun | hylätään: ei oikeutta | P2, O7 |
| H2 | Käyttäjä ei ole kirjautunut | yrittää samaa kuin H1:ssä | hylätään: kirjautuminen vaaditaan | P2 |
| H3 | – | suomenkielinen otsikko tai kuvaus puuttuu, vaikka englanninkielinen on annettu | hylätään: suomenkielinen teksti on pakollinen | P1 |
| H4 | – | otsikko on 101 merkkiä tai kuvaus 2001 merkkiä kummalla tahansa kielellä | hylätään: teksti on liian pitkä | P1 |
| H5 | Palvelu "Lentokenttäkyydit" on olemassa, vaikka piilotettuna | lisätään palvelu tai muutetaan toisen palvelun otsikoksi "lentokenttäkyydit" | hylätään: samanniminen palvelu on jo olemassa | P4 |
| H6 | Sama uusi otsikko lähetetään kahdessa samanaikaisessa lisäyksessä | molemmat saapuvat | toinen onnistuu, toinen hylätään: samanniminen palvelu on jo olemassa | P4 |
| H7 | – | kuva on yli 15 MB tai muuta tyyppiä kuin JPEG, PNG tai WebP | hylätään samoilla virheillä kuin blogissa (006: H6–H8) | P5, B2 |
| H8 | Kuvan käsittely tai tallennus epäonnistuu | tallennetaan palvelu kuvan kanssa | hylätään: kuvan tallennus epäonnistui | P5, B8 |
| H9 | Palvelua ei ole | muokataan, piilotetaan, siirretään tai poistetaan se | hylätään: palvelua ei löydy | P2 |
| H10 | Palvelu on piilotettu | kävijä avaa sen suoralla osoitteella tai hakee palvelulistan ohi frontin | piilotettua palvelua ei palauteta | P3 |

## Ei-tavoitteet

Tämä speksi ei kata seuraavia:

- Hinnat ja hintalaskuri (vastaus A8).
- Palvelun tilaaminen: kyyti toivotaan lomakkeella ([009](009-kyytitilaus.md)), paitsi Kela- ja sote-kyydit, jotka tilataan tilauskeskuksesta (vastaus A54).
- Automaattinen kääntäminen. SuperAdmin kirjoittaa englanninkieliset tekstit itse.
- Autojen ja yhteystietojen esittely ([010](010-julkinen-sivusto-ja-kieli.md)).
- Reitit ja statuskoodit (rajapinta.md) sekä ulkoasu (ui.md).

## Kysymykset ja vastaukset

Kirjoita vastaus Vastaus-sarakkeeseen; tyhjä = edetään oletuksella.

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A52 | (Korvattu vastauksilla A56 ja A62 2026-12-21.) Mitä palveluita sivustolla on heti julkaisun jälkeen? | Ei valmiita palveluita. SuperAdmin kirjoittaa ne sovelluksessa ennen kuin sivusto avataan. | Lentokenttäkyydit, Kela-kyydit ja sote-kyydit. SuperAdmin voi lisätä palveluita aina, ja uusi palvelu saa oman linkin naviin ja H1-otsikon |
| A53 | Ovatko palveluiden linkit suoraan navissa vai Palvelut-valikon alla? Jos palveluita on paljon, ne eivät mahdu navigaatioon rinnakkain, etenkään puhelimella. | "Palvelut" on navissa, ja sen alta avautuvat linkit jokaiseen palveluun. Hakukone löytää linkit kummassakin tavassa. | Palvelut-valikon alla |
| A54 | Tilataanko Kela- ja sote-kyydit tällä lomakkeella vai tilauskeskuksen kautta? Väärin tilatusta kyydistä asiakas voi jäädä ilman korvausta. | Palvelun sivulla kerrotaan, mistä kyyti tilataan. SuperAdmin tarkistaa ohjeen ennen julkaisua. | Kela- ja sote-kyydit tilataan aina palvelukeskuksen (tilauskeskuksen) kautta |

## Jäljitettävyys

| Sääntö | Kriteerit |
|---|---|
| P1 | A1, A2, A3, A11, A12, H3, H4 |
| P2 | A1, A6, A7, A8, A9, H1, H2, H9 |
| P3 | A1, A6, A7, A10, A17, H10 |
| P4 | A8, A16, H5, H6 |
| P5 | A4, A5, A9, H7, H8 |
| P6 | A1, A13, A14, A15 |
| P7 | A13, A15, A16 |
| P8 | A14 |
| B2, B7, B8 | A4, A5, A9, A18, A19, H7, H8 |
| B11 | A18, A19 |
