# 008 – Ilmoitukset

Lähteet: [Havainnot.md](../Havainnot.md), [Domain.md](../Domain.md). Julkinen sivusto: [010](010-julkinen-sivusto-ja-kieli.md).

Asiakkaan lisäys: "Julkisella etusivulla on ajankohtaiset ilmoitukset, joita SuperAdmin lisää, muokkaa ja poistaa." (Havainnot.md)

Merkinnät: pelkkä A1, A2… on hyväksymiskriteeri. Asiakkaan vastaukseen viitataan muodossa "vastaus A1".

## Tavoite

SuperAdmin kertoo etusivulla ajankohtaisista asioista, esim. juhlapyhien ajoista. Ilmoitus tulee näkyviin ja poistuu näkyvistä itsestään annettuina aikoina.

Ilmoitus on **tuleva** ennen Näkyy alkaen -aikaa, **voimassa** siitä alkaen ja **vanhentunut** Näkyy asti -ajasta alkaen. Tila lasketaan kellosta, eikä sitä tallenneta.

## Oletukset

| # | Oletus | Tila |
|---|---|---|
| O1 | Näkyy alkaen on oletuksena nykyhetki. Se saa olla myös menneisyydessä. | Päätetty |
| O2 | Ajat ovat Suomen aikaa (Europe/Helsinki) minuutin tarkkuudella, ja nykyhetki luetaan palvelimen kellosta. | Päätetty |
| O3 | "Uusin ensin" lasketaan Näkyy alkaen -ajasta. Jos ajat ovat samat, myöhemmin luotu on ensin. | Päätetty |
| O4 | Etusivulla näkyy enintään 5 ilmoitusta. Loput eivät näy kävijöille, mutta ne ovat hallintalistalla. | Vahvistettu (vastaus A66) |
| O5 | Näkyvyys tarkistetaan, kun sivu avataan. Avoinna oleva sivu ei päivity itsestään. | Päätetty |
| O6 | Poisto on lopullinen. Vanhentuneet ilmoitukset jäävät hallintalistalle, kunnes SuperAdmin poistaa ne. | Päätetty |
| O7 | Kirjoittajan nimi ei näy sivustolla. | Päätetty |
| O8 | Englanninkielisen otsikon ja sisällön voi antaa toisistaan riippumatta. Puuttuvan tilalla näytetään suomenkielinen. | Vahvistettu (vastaus A19) |
| O9 | Etusivulla ilmoituksesta näkyvät vain otsikko ja sisältö, ei päivämäärää. Ajat näkyvät vain hallintalistalla. | Vahvistettu (vastaus A67) |

## Käyttäjätarinat

- SuperAdminina haluan kertoa poikkeusajoista etukäteen, jotta asiakkaat osaavat varautua.
- SuperAdminina haluan, että ilmoitus poistuu itsestään, jottei sivulla ole vanhaa tietoa.
- Kävijänä haluan nähdä ajankohtaiset asiat heti etusivulla.

## Hyväksymiskriteerit

Esimerkeissä nykyhetki on ma 4.1.2027 kello 12:00, ellei toisin sanota.

### Onnistuneet tilanteet

**A1. Ilmoitus heti näkyviin**
- Given käyttäjä on SuperAdmin
- When hän lisää ilmoituksen muuttamatta alkamisaikaa ja ilman päättymisaikaa
- Then ilmoitus näkyy etusivulla heti ja siihen asti, kunnes se poistetaan. Kävijä näkee otsikon ja sisällön mutta ei päivämäärää (I1, I3, I4, O1, O9)

**A2. Ajastettu ilmoitus**
- Given ilmoitus näkyy alkaen ti 8:00 ja asti ke 8:00
- When kävijä avaa etusivun ti 7:59, ti 8:00, ke 7:59 ja ke 8:00
- Then ilmoitus näkyy vain ti 8:00 ja ke 7:59 (I4)

**A3. Enintään viisi ilmoitusta**
- Given voimassa on 6 ilmoitusta
- When kävijä avaa etusivun
- Then hän näkee 5 uusinta uusin ensin (I4, O3)

**A4. Ilmoitus englanniksi**
- Given ilmoituksella on englanninkielinen otsikko mutta ei englanninkielistä sisältöä
- When kävijä lukee etusivua englanniksi
- Then otsikko näkyy englanniksi ja sisältö suomeksi (I1, O8)

**A5. Muokkaus**
- Given ilmoitus on voimassa
- When SuperAdmin korjaa sen sisältöä
- Then uusi teksti näkyy etusivulla ja Muokattu-aika tallentuu. Alkuperäinen kirjoittaja ja luontiaika eivät muutu (I3, I5)

**A6. Voimassaolon jatkaminen**
- Given ilmoitus on vanhentunut
- When SuperAdmin siirtää päättymisajan huomiseen
- Then ilmoitus näkyy taas etusivulla (I3, I4)

**A7. Poisto**
- Given ilmoitus on voimassa
- When SuperAdmin poistaa sen
- Then se poistuu etusivulta ja hallintalistalta (I3, O6)

**A8. Hallintalista**
- Given järjestelmässä on tuleva, voimassa oleva ja vanhentunut ilmoitus
- When SuperAdmin avaa hallintalistan
- Then hän näkee kaikki kolme ja kunkin tilan (I3, I4)

**A9. Ei ilmoituksia**
- Given yhtään ilmoitusta ei ole voimassa
- When kävijä avaa etusivun
- Then ilmoitusten osiota ei näytetä lainkaan (I4)

**A10. Raja-arvot**
- Given SuperAdmin lisää ilmoituksen
- When otsikot ovat 1 tai 100 merkkiä ja sisällöt 1 tai 2000 merkkiä
- Then ilmoitus luodaan (I1)

**A11. HTML näkyy tekstinä**
- Given käyttäjä on SuperAdmin
- When hän kirjoittaa sisältöön `<b>Suljettu</b>`
- Then teksti näkyy etusivulla sellaisenaan (I1)

### Hylkäykset

Hylkäys ei muuta mitään tietoja.

| # | Given | When | Then | Sääntö |
|---|---|---|---|---|
| H1 | Käyttäjä on Admin | yrittää avata hallintalistan tai lisätä, muokata tai poistaa ilmoituksen | hylätään: ei oikeutta | I3 |
| H2 | Käyttäjä ei ole kirjautunut | yrittää samaa kuin H1:ssä | hylätään: kirjautuminen vaaditaan | I3 |
| H3 | – | suomenkielinen otsikko tai sisältö puuttuu tai on pelkkiä välilyöntejä | hylätään: suomenkielinen teksti on pakollinen | I1 |
| H4 | – | otsikko on 101 merkkiä tai sisältö 2001 merkkiä kummalla tahansa kielellä | hylätään: teksti on liian pitkä | I1 |
| H5 | – | päättymisaika on sama kuin alkamisaika tai sitä ennen | hylätään: päättymisajan on oltava alkamisajan jälkeen | I2 |
| H6 | Pyyntö tehdään ohi frontin | pyynnössä on mukana toinen kirjoittaja tai luontiaika | annetut arvot ohitetaan | I5 |
| H7 | Ilmoitusta ei ole | muokataan tai poistetaan se | hylätään: ilmoitusta ei löydy | I3 |
| H8 | Ilmoitus on tuleva tai vanhentunut | kävijä hakee ilmoitukset ohi frontin | ilmoitusta ei palauteta | I4 |

## Ei-tavoitteet

Tämä speksi ei kata seuraavia:

- Ilmoitusten lähettäminen sähköpostilla tai puhelimeen.
- Kuvat ja linkkien muotoilu ilmoituksissa.
- Työntekijöiden sisäiset viestit: niihin käytetään muistiinpanoja ([011](011-muistiinpanot.md)).
- Reitit ja statuskoodit (rajapinta.md) sekä ulkoasu (ui.md).

## Kysymykset ja vastaukset

Kirjoita vastaus Vastaus-sarakkeeseen; tyhjä = edetään oletuksella.

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A66 | Montako ilmoitusta etusivulla näkyy enintään (O4)? Jos voimassa on enemmän, vanhimmat eivät näy kävijöille. | 5. Luku on asetus (asetukset.md), joten sen voi muuttaa ilman koodimuutosta. | 5 sopii |
| A67 | Näkyykö etusivun ilmoituksessa päivämäärä (esim. "Julkaistu 4.1.2027")? | Ei. Kävijä näkee vain otsikon ja sisällön, koska vanhentunut ilmoitus poistuu itsestään. | Ei näy |

## Jäljitettävyys

| Sääntö | Kriteerit |
|---|---|
| I1 | A1, A4, A10, A11, H3, H4 |
| I2 | H5 |
| I3 | A1, A5, A6, A7, A8, H1, H2, H7 |
| I4 | A1, A2, A3, A6, A8, A9, H8 |
| I5 | A5, H6 |
