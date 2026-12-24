# 004 – Autot

Lähteet: [Tilaus.md](../Tilaus.md), [Havainnot.md](../Havainnot.md), [Domain.md](../Domain.md), [Nykyinen-sivusto.md](../Nykyinen-sivusto.md) (autonumero, vastaukset A57, A63 ja A64). Vuorot: [005](005-vuorokalenteri.md). Muistiinpanot: [011](011-muistiinpanot.md).

Tilaus: "hänellä on 2 taksia, E mercedezbenz, sekä vw caddy max."

Merkinnät: pelkkä A1, A2… on hyväksymiskriteeri. Asiakkaan vastaukseen viitataan muodossa "vastaus A1".

## Tavoite

SuperAdmin pitää yrityksen autot ajan tasalla: lisää, muokkaa ja poistaa autoja sekä siirtää auton huoltoon ja takaisin käyttöön. Auton muutos ei hävitä vuoroja.

## Oletukset

| # | Oletus | Tila |
|---|---|---|
| O1 | Yrityksen kaksi autoa luodaan seedillä. Uusi ajo ei luo niitä toiseen kertaan eikä muuta niiden tietoja. Mercedeksen autonumero on 12944 ja rekisterinumero LSK-149. Caddyn numeroita ei vielä tiedetä, joten seedissä on paikkamerkit: autonumero `0` ja rekisterinumero `XXX-002`. Myös paikkamäärät (4) ovat paikkamerkkejä. SuperAdmin korjaa paikkamerkit sovelluksessa. | Vahvistettu (vastaukset A47, A57 ja A63) |
| O2 | Uusi auto on aina tilassa Käytössä. | Päätetty |
| O3 | Kaikki kirjautuneet näkevät autolistan ja autojen tilan, mutta vain SuperAdmin muuttaa niitä. | Odottaa asiakkaan vahvistusta |
| O4 | Autolistalla ei ole poistettuja autoja. Järjestys on nimen mukaan. | Päätetty |
| O5 | Nimen, rekisterinumeron ja autonumeron alusta ja lopusta poistetaan välilyönnit. Rekisterinumeron muotoa ei tarkisteta muuten kuin pituudesta. Autonumerossa saa olla vain numeroita. | Päätetty |
| O6 | Auton voi siirtää huoltoon, vaikka sillä on vuoro kesken. Vuoro säilyy. | Päätetty |
| O7 | Paikkamäärä tarkoittaa matkustajia ilman kuljettajaa. | Päätetty |
| O8 | Autolla voi olla yksi kuva, joka lisätään, vaihdetaan ja poistetaan auton lomakkeella. Kuva näkyy sivuston kaluston kortissa ja hallinnan autolistalla. Kuva on julkinen, joten lomake muistuttaa rajaamaan rekisterikilven pois (C7). Sovellus ei tunnista kilpeä kuvasta. | Oletus (A119) |

## Käyttäjätarinat

- SuperAdminina haluan lisätä uuden auton, jotta voin merkitä sille vuoroja.
- SuperAdminina haluan siirtää auton huoltoon, jotta sille ei vahingossa merkitä uusia vuoroja.
- SuperAdminina haluan poistaa myydyn auton ilman, että vanhat vuorot katoavat.
- SuperAdminina haluan lisätä autolle kuvan, jotta asiakas näkee, millaisella autolla kyyti ajetaan.
- Työntekijänä haluan nähdä, mitkä autot ovat käytössä.

## Hyväksymiskriteerit

### Onnistuneet tilanteet

**A1. Alkutilanne**
- Given tietokannassa ei ole autoja
- When seed ajetaan kaksi kertaa
- Then järjestelmässä on tasan kaksi autoa, Mercedes-Benz E (autonumero 12944) ja Volkswagen Caddy Maxi (autonumero `0`), ja molemmat ovat Käytössä (O1)

**A2. Auton lisääminen**
- Given käyttäjä on SuperAdmin
- When hän lisää auton nimellä "Toyota Proace", rekisterinumerolla ` abc-123 `, autonumerolla ` 13001 ` ja paikkamäärällä 8
- Then auto luodaan tilaan Käytössä, ja rekisterinumero tallennetaan muodossa `ABC-123` ja autonumero muodossa `13001` (C1, C2, O2, O5)

**A3. Auton muokkaus**
- Given auto on olemassa
- When SuperAdmin muuttaa sen nimeä, autonumeroa ja paikkamäärää mutta ei rekisterinumeroa
- Then tiedot muuttuvat, eikä auton oma rekisterinumero aiheuta virhettä (C1, C3, vastaus A63)

**A4. Huoltoon siirtäminen**
- Given autolla on kaksi tulevaa vuoroa
- When SuperAdmin siirtää auton huoltoon
- Then auton tila on Huollossa, molemmat vuorot säilyvät, ja SuperAdmin näkee niistä varoituksen (C4)

**A5. Takaisin käyttöön**
- Given auto on Huollossa, ja sillä on tulevia vuoroja
- When SuperAdmin palauttaa sen käyttöön
- Then auton tila on Käytössä, varoitukset poistuvat, ja autolle voi taas lisätä vuoroja (C1, C4)

**A6. Auton poisto**
- Given autolla on vain päättyneitä vuoroja
- When SuperAdmin poistaa auton
- Then auto poistuu autolistalta, ja päättyneet vuorot näkyvät kalenterissa edelleen auton nimellä (C5, O4)

**A7. Työntekijä näkee autot**
- Given käyttäjä on Admin
- When hän avaa autolistan
- Then hän näkee autojen nimen, rekisterinumeron, autonumeron, paikkamäärän ja tilan (O3)

**A8. Raja-arvot**
- Given SuperAdmin lisää auton
- When nimi on 1 tai 100 merkkiä, rekisterinumero 1 tai 10 merkkiä, autonumero 1 tai 10 numeroa ja paikkamäärä 1 tai 8
- Then auto luodaan (C2)

**A9. Poistetun auton rekisterinumero**
- Given auto `ABC-123` on poistettu
- When SuperAdmin lisää uuden auton rekisterinumerolla `ABC-123`
- Then auto luodaan, ja vanhan auton vuorot pysyvät vanhalla autolla (C3, vastaus A45)

**A10. Kalusto sivustolla**
- Given autoja on kolme: Käytössä, Huollossa ja poistettu
- When kävijä avaa sivuston kaluston
- Then hän näkee kaksi korttia, joissa on auton nimi, paikkamäärä ja autonumero, mutta ei rekisterinumeroa eikä tilaa (C7, vastaukset A57 ja A64)

**A11. Auton kuva**
- Given käyttäjä on SuperAdmin
- When hän lisää auton nimellä "Toyota Proace" ja liittää JPEG-kuvan ja kuvaustekstin
- Then kuva tallennetaan WebP:nä nimellä `autot/toyota-proace.webp` ilman piilotietoja, ja se näkyy autolistalla ja sivuston kaluston kortissa kuvausteksteineen sivun kielellä (C7, C8, B8, B9, B11, O8)

**A12. Kuvan vaihto ja poisto**
- Given autolla on kuva `autot/toyota-proace.webp`
- When SuperAdmin vaihtaa kuvan, poistaa sen ja lisää myöhemmin uuden
- Then uusi kuva saa aina uuden numeron (`toyota-proace-2.webp`, `toyota-proace-3.webp`), ja vanha tiedosto poistuu levyltä joka kerta (B7, B11)

**A13. Kuva säilyy muokkauksessa**
- Given autolla on kuva
- When SuperAdmin muuttaa vain auton nimeä tai tilaa
- Then kuva ja sen tiedostonimi eivät muutu (B11)

**A14. Poistetun auton kuva**
- Given autolla on kuva
- When SuperAdmin poistaa auton
- Then kuvatiedosto poistuu levyltä (C8, B7)

**A15. Kaksi samannimistä autoa**
- Given autolla "Toyota Proace" on kuva
- When SuperAdmin lisää toisen auton samalla nimellä ja kuvalla
- Then toisen auton kuva saa seuraavan vapaan numeron, ja kummankin auton kuva säilyy (B11)

### Hylkäykset

Hylkäys ei muuta mitään tietoja.

| # | Given | When | Then | Sääntö |
|---|---|---|---|---|
| H1 | Käyttäjä on Admin | yrittää lisätä, muokata tai poistaa auton tai vaihtaa sen tilaa | hylätään: ei oikeutta | C1 |
| H2 | Käyttäjä ei ole kirjautunut | yrittää avata hallinnan autolistan tai tehdä samaa kuin H1:ssä | hylätään: kirjautuminen vaaditaan | C1, O3 |
| H3 | – | nimi puuttuu, on pelkkiä välilyöntejä tai on 101 merkkiä | hylätään: nimi on virheellinen | C2 |
| H4 | – | rekisterinumero puuttuu tai on 11 merkkiä | hylätään: rekisterinumero on virheellinen | C2 |
| H5 | – | paikkamäärä on 0, 9 tai 2,5 | hylätään: paikkamäärä on 1–8 | C2 |
| H6 | `ABC-123` on käytössä | lisätään auto tai muutetaan toisen auton rekisterinumeroksi `abc-123` | hylätään: rekisterinumero on jo käytössä | C3 |
| H7 | Sama uusi rekisterinumero lähetetään kahdessa samanaikaisessa lisäyksessä | molemmat saapuvat | toinen onnistuu, toinen hylätään: rekisterinumero on jo käytössä | C3 |
| H8 | Autolla on tuleva vuoro | SuperAdmin poistaa auton | hylätään: autolla on tulevia vuoroja | C5 |
| H9 | Autolla on vuoro kesken | SuperAdmin poistaa auton | hylätään: autolla on vuoro kesken | C5, vastaus A46 |
| H10 | Autoa ei ole tai se on poistettu | muokataan, poistetaan tai vaihdetaan tilaa | hylätään: autoa ei löydy | C1, C5 |
| H11 | – | autonumero puuttuu, on 11 numeroa tai siinä on muita merkkejä kuin numeroita (esim. `12A44`) | hylätään: autonumero on virheellinen | C2, O5 |
| H12 | Autonumero `12944` on käytössä | lisätään auto tai muutetaan toisen auton autonumeroksi `12944` | hylätään: autonumero on jo käytössä | C3 |
| H13 | – | kuva on GIF tai yli 15 MB, tai kuvia on kaksi | hylätään: kuvan tyyppi, koko tai määrä on virheellinen | C8, B2 |
| H14 | Autolla ei ole kuvaa | annetaan kuvausteksti ilman kuvaa, tai kuvausteksti on 151 merkkiä | hylätään: kuvausteksti on virheellinen | C8, B9 |
| H15 | Autolla on kuva | uutta kuvaa ei voi käsitellä, tai auton tiedot hylätään (esim. H6) | hylätään: auton tiedot ja vanha kuva säilyvät, eikä levylle jää uutta tiedostoa | C8, B7 |

## Ei-tavoitteet

Tämä speksi ei kata seuraavia:

- Vuorojen lisääminen ja siirtäminen toiselle autolle sekä varoituksen ulkoasu kalenterissa ([005](005-vuorokalenteri.md)).
- Kaluston sivun ulkoasu ja paikka sivustolla ([010](010-julkinen-sivusto-ja-kieli.md), ui.md). Tämä speksi kattaa vain sen, mitä kortissa näkyy (A10). Auton toivominen lomakkeella ([009](009-kyytitilaus.md)).
- Huoltohistoria, kilometrit, kulut ja katsastuspäivät. Huomiot autosta kirjoitetaan muistiinpanoihin ([011](011-muistiinpanot.md)).
- Useampi kuva samasta autosta ja poistetun auton palautus.
- Reitit ja statuskoodit (rajapinta.md) sekä lomakkeiden ulkoasu (ui.md).

## Kysymykset ja vastaukset

A45–A47 on vastattu 2026-12-18.

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A45 | Voiko poistetun auton rekisterinumerolla lisätä auton uudelleen (esim. auto poistettiin vahingossa)? | Kyllä. Tarkennetaan sääntöön C3. | Kyllä |
| A46 | Voiko auton poistaa, kun sillä on vuoro kesken? C5 mainitsee vain tulevat vuorot. | Ei. Tarkennetaan sääntöön C5. | Ei |
| A47 | Mitkä ovat autojen rekisterinumerot ja montako matkustajaa niihin mahtuu? | Seedissä on keksityt rekisterinumerot ja 4 paikkaa kummassakin, ja SuperAdmin korjaa ne sovelluksessa. | Oletus. Auton voi myös laittaa huoltoon, jolloin sitä ei voi lisätä vuoroille (V4, C4). Täydennys 2026-12-24: Mercedeksen rekisterinumero on LSK-149. |
| A119 | Miten auton kuva toimii? Asiakas pyysi 2026-12-24, että autolle voi lisätä kuvan. | Yksi valinnainen kuva, jonka SuperAdmin lisää auton lomakkeella. Samat säännöt kuin palvelun kuvalla (C8), valinnainen kuvausteksti kahdella kielellä. Kuva näkyy kaluston kortissa ja autolistalla (C7), ja se poistetaan auton mukana. | Edetään oletuksella (2026-12-24) |

## Jäljitettävyys

| Sääntö | Kriteerit |
|---|---|
| C1 | A2, A3, A5, H1, H2, H10 |
| C2 | A2, A8, H3, H4, H5, H11 |
| C3 | A3, A9, H6, H7, H12 |
| C4 | A4, A5 |
| C5 | A6, H8, H9, H10 |
| C7 | A10, A11 |
| C8 | A11–A15, H13, H14, H15 |
| O3 (ei vielä domain-sääntöä) | A7, H2 |
