# Nykyinen sivusto

Asiakkaan nykyinen sivusto https://taksimikkeli.com/, luettu 2026-12-21. Sivuston on tehnyt Manse Media. Tiedosto kuvaa sivuston sellaisena kuin se oli lukuhetkellä, eikä sitä muokata jälkikäteen (kuten [Tilaus.md](Tilaus.md)). Päätökset ovat tämän tiedoston lopussa olevissa vastauksissa A56–A65, ja niistä seuraavat muutokset on viety Domain.md:hen ja spekseihin.

Uuteen sivustoon otetaan **sisältö** (palvelut, yhteystiedot ja aiheet), ei ulkoasua eikä koodia. Ulkoasu kuvataan erikseen tiedostossa ui.md.

## Yritys

| Tieto | Arvo |
|---|---|
| Yritys | VO-LA Verner Oy |
| Yrittäjä ja kuljettaja | Mikko Muttilainen |
| Puhelin | 040 511 8663 |
| Sähköposti | mikko@taksimikkeli.com |
| Kelan tilausnumero | 0800 415 700 (maksuton) |
| Autonumero | 12944 |
| Alue | Mikkeli, pidemmät matkat myös muualle |

## Rakenne

Sivusto on yksi pitkä sivu, jonka osioihin navigaatio hyppää ankkurilinkeillä. Alasivuja ei ole.

| # | Osio | Sisältö |
|---|---|---|
| 1 | Navigaatio | Palvelut, Kela-taksi, Kuljettaja, Yhteystiedot ja puhelinnumero linkkinä. Puhelimessa avautuva valikko. |
| 2 | Hero | Otsikko "Taksi Mikkeli – Luotettava kyyti nopeasti", lyhyt esittely, soittopainike ja avainsanat (paikallinen, Kela-kyydit, siisti Mercedes, ennakkovaraukset). |
| 3 | Palvelut | Otsikko "Taksipalvelut Mikkelissä" ja kuusi korttia (ks. alla). |
| 4 | Miksi valita meidät | Täsmällinen, turvallinen, palveluhenkinen ja paikallinen. Lisäksi Kela-kyydit ja pidemmät matkat. Soittopainike. |
| 5 | Kuljettaja | Kuva ja esittely: yrittäjä on paikallinen mikkeliläinen taksiyrittäjä. Ystävällinen palvelu, rauhallinen ajotapa, siisti Mercedes. |
| 6 | Kela-taksi | Mihin Kela-kyytejä ajetaan (sairaala-, hoito-, tutkimus- ja kuntoutusmatkat, pitkät Kela-kuljetukset). Tilaus Kelan numerosta, autonumero ja yrittäjän puhelin lisäkysymyksiin. |
| 7 | Usein kysyttyä | Seitsemän kysymystä: miten taksi tilataan, mitä kyyti maksaa, Kela-kyydit, ennakkovaraus, korttimaksu, kyydit Mikkelin ulkopuolelle ja turvaistuin. |
| 8 | Yhteystiedot ja alatunniste | Yhteystiedot (ks. yllä) ja tekijänoikeusrivi. |
| 9 | Evästeruutu | Toiminnalliset (aina päällä), asetukset, tilastot ja markkinointi. Hyväksy, kiellä tai valitse. |

## Palvelut

| # | Palvelu | Sisältö lyhyesti |
|---|---|---|
| 1 | Perus taksipalvelu | Kyydit Mikkelissä nopeasti ja turvallisesti. |
| 2 | Kela-kyydit | Kela-korvattavat matkat. Tilataan Kelan tilausnumerosta. |
| 3 | Ennakkovaraukset | Kyydin voi varata etukäteen puhelimella. |
| 4 | Pitkät matkat | Esimerkiksi Savonlinna, Kuopio ja Helsinki. |
| 5 | Yritysasiakkaat | Sopimus- ja yritysajot. |
| 6 | Perhekuljetukset | Turvaistuin saatavilla, kun kyyti varataan ennakkoon. |

## Mitä sivustolla ei ole

- Hinnastoa ei ole. Hinta riippuu matkasta, ajasta ja lisäpalveluista, ja arvion saa puhelimella (sama kuin vastaus A8).
- Lomaketta ja verkkovarausta ei ole, vaan kyyti tilataan puhelimella. Uuteen sivustoon tulee kyytitilauslomake ([009](specs/009-kyytitilaus.md)).
- Blogia, ilmoituksia ja kirjautumista ei ole.
- Autoista mainitaan vain Mercedes. Tilauksen mukaan autoja on kaksi (Mercedes-Benz E ja VW Caddy Maxi).

## Erot nykyisiin dokumentteihin

| Asia | Dokumenteissa ennen | Nykyisellä sivulla | Päätös |
|---|---|---|---|
| Palvelut alussa | Lentokenttä-, Kela- ja sote-kyydit (vastaus A52) | Kuusi palvelua | Kuusi palvelua, lentokenttä- ja sote-kyydit pois (vastaukset A56 ja A62) |
| Autonumero | Ei mainittu | Kela-osiossa | Jokaisella autolla oma autonumero, joka näkyy kaluston kortissa (vastaukset A57, A63 ja A64) |
| Tilauskeskuksen yhteystiedot | SuperAdmin lisää ne (007 O12) | 0800 415 700, auto 12944 | Seed-tekstiin (vastaus A57) |
| Kuljettajan esittely | Ei mainittu | Oma osio | Tulee etusivulle (vastaus A58) |
| Usein kysyttyä | Ei mainittu | Oma osio | Tulee (vastaus A59) |
| Evästeruutu | Ei mainittu | On | Tulee: välttämättömät aina, tilastot suostumuksella (vastaukset A60 ja A65) |

## Kysymykset ja vastaukset

Kirjoita vastaus Vastaus-sarakkeeseen; tyhjä = edetään oletuksella.

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A56 | Mitkä palvelut seed luo: vastauksen A52 kolme vai nykyisen sivun kuusi? | A52:n kolme ja nykyisen sivun palvelut piilotettuina luonnoksina. | Käytetään nykyisen sivun kuutta palvelua |
| A57 | Lisätäänkö Kela-kyydin tekstiin Kelan tilausnumero 0800 415 700 ja autonumero 12944? | Kyllä. | Lisätään. Lisäksi autonumero näkyy aina kaluston korteissa |
| A58 | Tuleeko kuljettajan esittely uuden sivuston etusivulle? | Kyllä, kiinteänä tekstinä (UI), ei SuperAdminin hallittavana. | Kyllä tulee. Kuljettaja on yrittäjä itse |
| A59 | Tuleeko Usein kysyttyä -osio uudelle sivustolle? | Kyllä, kiinteänä tekstinä (UI), ei SuperAdminin hallittavana. | Tulee |
| A60 | Tarvitaanko evästeruutu? | Ei, jos sivustolla ei ole analytiikkaa eikä markkinointievästeitä. | Kyllä |
| A61 | Pysyykö puhelintilaus pääkanavana kyytitilauslomakkeen rinnalla (soittopainike navigaatiossa)? | Kyllä. | Edetään oletuksella (2026-12-21) |

### Tarkennukset vastauksiin A56, A57 ja A60

Vastaukset muuttavat domainia (autoon tulee uusi tieto) ja jättävät aukkoja, joten niistä kysytään vielä:

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A62 | Jäävätkö lentokenttäkyydit ja sote-kyydit (vastaus A52) pois alkutilanteesta? Sote-kyydeistä on ohje, että ne tilataan tilauskeskuksen kautta (A54). | Kyllä, jäävät pois. SuperAdmin voi lisätä ne myöhemmin. Kela-kyydin teksti kertoo edelleen, että kyyti tilataan Kelan numerosta. | Kyllä, jäävät pois |
| A63 | Onko jokaisella autolla oma autonumero, ja mikä on Caddyn numero? | Jokaisella autolla on oma autonumero. Se on pakollinen, 1–10 numeroa, eikä kahdella käytössä olevalla autolla voi olla samaa numeroa. Seedissä Mercedeksellä on 12944 ja Caddyllä paikkamerkki, jonka SuperAdmin korjaa (kuten rekisterinumero, vastaus A47). | SuperAdmin voi muokata autojen numeroita ja muita tietoja. Caddyn numero ei ole vielä tiedossa |
| A64 | Mitä kaluston kortissa näkyy sivuston kävijälle? | Auton nimi, paikkamäärä ja autonumero. Rekisterinumero ja tila (Käytössä tai Huollossa) eivät näy. Huollossa oleva auto näkyy kortilla normaalisti. Poistettu auto ei näy. | Oletus |
| A65 | Mitä evästeitä sivustolla on, eli mitä evästeruudussa valitaan? | Välttämättömät evästeet (kirjautuminen, kielivalinta) ovat aina päällä. Lisäksi kävijätilastot, jotka otetaan käyttöön vain suostumuksella. Markkinointievästeitä ei ole. Tilastotyökalu valitaan arkkitehtuuri.md:ssä. | Oletus |
