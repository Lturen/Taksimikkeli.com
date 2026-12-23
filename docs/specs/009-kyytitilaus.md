# 009 – Kyytitilaus

Lähteet: [Havainnot.md](../Havainnot.md) (A8, A11, A12), [Domain.md](../Domain.md) (A14, A40–A44, A55), [Nykyinen-sivusto.md](../Nykyinen-sivusto.md) (A57, A61). Autot: [004](004-autot.md). Palvelut: [007](007-palvelut.md).

Asiakkaan vastaus A8: "Oletus käy, lisätään tilaus lomake."

Merkinnät: pelkkä A1, A2… on hyväksymiskriteeri. Asiakkaan vastaukseen viitataan muodossa "vastaus A1".

## Tavoite

Kävijä toivoo sivuston lomakkeella kyytiä paikasta toiseen haluamaansa aikaan kirjautumatta. SuperAdmin saa tilauksesta sähköpostin, avaa tilauksen järjestelmässä ja hyväksyy tai hylkää sen. Tilaaja saa päätöksestä sähköpostin. Tilaus ja sen henkilötiedot poistuvat kuukauden kuluttua.

Lomake on kyytitoive, ei sitova varaus: kyyti on sovittu vasta, kun SuperAdmin on hyväksynyt sen. Puhelin pysyy pääkanavana (vastaus A61), ja kiireellinen kyyti tilataan soittamalla.

Tilauksen tila on **Uusi**, kunnes SuperAdmin tekee päätöksen, jonka jälkeen se on **Hyväksytty** tai **Hylätty** (R8).

## Oletukset

| # | Oletus | Tila |
|---|---|---|
| O1 | Kenttien pituudet: nimi 1–100, puhelinnumero 5–20 merkkiä (numerot, välilyönnit, `+` ja `-`), nouto-osoite ja määränpää 1–200, lisätiedot enintään 1000 merkkiä. Tekstien alusta ja lopusta poistetaan välilyönnit. | Vahvistettu (vastaus A71) |
| O2 | Ajat ovat Suomen aikaa (Europe/Helsinki) minuutin tarkkuudella, ja nykyhetki luetaan palvelimen kellosta (kuten 008 O2). | Päätetty |
| O3 | Lomakkeella kerrotaan ennen kenttiä, että Kela- ja sote-kyydit tilataan tilauskeskuksesta, ja näytetään Kelan tilausnumero 0800 415 700. Lomake ei estä niitä, koska tilaajan tarvetta ei voi tunnistaa. | Vahvistettu (vastaukset A54 ja A57) |
| O4 | Lomakkeella kerrotaan, että kyyti on sovittu vasta vahvistuksen jälkeen, että kyyti tilataan vähintään 2 tuntia etukäteen ja että kiireellisen kyydin voi tilata puhelimella. Puhelinnumero näytetään. | Vahvistettu (vastaukset A61 ja A68) |
| O5 | Toivotun auton listalla näkyvät auton nimi, paikkamäärä ja autonumero, kuten kaluston kortissa (C7). Valinta "Ei toivetta" on oletuksena. | Päätetty |
| O6 | Jos yksikään auto ei ole Käytössä, lomake näyttää viestin, että kyyti tilataan puhelimella, eikä tilausta voi lähettää (R3). | Päätetty |
| O7 | Lähetyksen jälkeen tilaaja näkee viestin, että pyyntö on vastaanotettu ja vahvistus tulee sähköpostiin. Erillistä kuittausta sähköpostiin ei lähetetä; ensimmäinen sähköposti tilaajalle on päätös (R12). | Vahvistettu (vastaus A69) |
| O8 | Hallintalistalla ovat ensin Uudet tilaukset noutoajan mukaan (aikaisin ensin), sitten käsitellyt käsittelyajan mukaan (uusin ensin). | Päätetty |
| O9 | SuperAdmineille lähtevä sähköposti (R7) on suomeksi lomakkeen kielestä riippumatta. Tilaajalle lähtevä on lomakkeen kielellä (R12). | Päätetty |
| O10 | Sähköpostin "Avaa tilaus" -linkki vie kirjautumiseen, jos SuperAdmin ei ole kirjautunut, ja kirjautumisen jälkeen suoraan tilaukseen. | Päätetty |
| O11 | Poisto kuukauden jälkeen (R10) tehdään kerran vuorokaudessa ajettavalla tehtävällä, joten tilaus voi olla järjestelmässä enintään vuorokauden yli kuukauden. | Vahvistettu (vastaus A93) |

## Käyttäjätarinat

- Kävijänä haluan pyytää kyytiä lomakkeella, jotta minun ei tarvitse soittaa.
- Kävijänä haluan tietää sähköpostilla, saanko kyydin.
- SuperAdminina haluan tiedon uudesta tilauksesta heti, myös ajon aikana.
- SuperAdminina haluan kertoa tilaajalle hinnan tai hylkäyksen syyn.
- Tilaajana haluan, ettei henkilötietojani säilytetä tarpeettomasti.

## Hyväksymiskriteerit

Esimerkeissä nykyhetki on ma 4.1.2027 kello 12:00, Mercedes-Benz E (4 paikkaa) ja VW Caddy Maxi (7 paikkaa) ovat Käytössä, ja järjestelmässä on kaksi SuperAdminia, ellei toisin sanota.

### Onnistuneet tilanteet

**A1. Kyytitilauksen lähettäminen**
- Given kävijä ei ole kirjautunut
- When hän täyttää pakolliset kentät (noutoaika ti 5.1.2027 klo 8:00, 2 henkilöä), ruksaa suostumuksen ja lähettää lomakkeen
- Then tilaus tallentuu tilaan Uusi, kävijä näkee vahvistusviestin, ja suostumuksen aika, IP-osoite, laite, kieli ja luontiaika tallentuvat palvelimella (R1, R4, R5, R9, O7)

**A2. Ilmoitus SuperAdmineille**
- Given kävijä lähettää tilauksen
- When tilaus on tallennettu
- Then molemmat SuperAdminit saavat sähköpostin, jossa ovat noutoaika, henkilömäärä, laite, IP-osoite ja "Avaa tilaus" -painike, mutta ei tilaajan nimeä, puhelinnumeroa, sähköpostia eikä osoitteita. Työntekijät eivät saa viestiä (R7, O9, vastaus A40)

**A3. Toivottu auto ja lisätiedot**
- Given lomakkeella on valittavana kaksi autoa
- When kävijä valitsee Caddyn, kirjoittaa lisätietoihin "Iso matkalaukku" ja ilmoittaa 6 henkilöä
- Then tilaus tallentuu toivotulla autolla ja lisätiedoilla (R1, R3, C6, O5)

**A4. Huollossa oleva auto ei ole valittavana**
- Given Caddy on Huollossa
- When kävijä avaa lomakkeen
- Then toivotun auton listalla on vain Mercedes, ja henkilömäärä voi olla enintään 4 (R3, C6)

**A5. Lomakkeen ohje Kela-kyydeistä**
- Given kävijä avaa lomakkeen
- When hän lukee lomaketta ennen kenttiä
- Then hän näkee, että Kela- ja sote-kyydit tilataan tilauskeskuksesta, Kelan numeron 0800 415 700, tiedon, että kyyti on sovittu vasta vahvistuksen jälkeen ja tilataan vähintään 2 tuntia etukäteen, sekä puhelinnumeron kiireellisiä kyytejä varten (O3, O4)

**A6. Hyväksyntä viestin kanssa**
- Given tilaus on Uusi, ja se on lähetetty englanniksi
- When SuperAdmin avaa sen, kirjoittaa viestin "Hinta noin 35 €" ja hyväksyy
- Then tilauksen tila on Hyväksytty, käsittelijä ja käsittelyaika tallentuvat, ja tilaaja saa englanninkielisen sähköpostin, jossa on viesti sellaisenaan (R8, R11, R12, R14)

**A7. Hylkäys ilman viestiä**
- Given tilaus on Uusi
- When SuperAdmin hylkää sen kirjoittamatta viestiä
- Then tila on Hylätty, ja tilaaja saa sähköpostin, että kyytiä ei voida ajaa (R8, R11, R12)

**A8. "Avaa tilaus" -linkki**
- Given SuperAdmin ei ole kirjautunut
- When hän avaa sähköpostin linkin
- Then hän ohjautuu kirjautumiseen, kirjautumisen jälkeen tilaukseen, eikä tila muutu ennen kuin hän vahvistaa päätöksen (R13, O10)

**A9. Ilmoituksen lähetys epäonnistuu**
- Given sähköpostipalvelin ei vastaa
- When kävijä lähettää tilauksen
- Then tilaus tallentuu silti, kävijä näkee saman vahvistusviestin, ja tilaus näkyy SuperAdminin hallintalistalla (R7)

**A10. Vastauksen lähetys epäonnistuu**
- Given sähköpostipalvelin ei vastaa
- When SuperAdmin hyväksyy tilauksen
- Then tila on Hyväksytty, Vastaus lähetetty -aika jää tyhjäksi, ja SuperAdmin näkee kehotuksen soittaa tilaajalle ja tämän puhelinnumeron (R12)

**A11. Hallintalista**
- Given järjestelmässä on kaksi Uutta (noutoajat ke ja ti) ja yksi Hyväksytty tilaus
- When SuperAdmin avaa hallintalistan
- Then järjestys on ti-tilaus, ke-tilaus, Hyväksytty, ja hän näkee jokaisen tilauksen kaikki tiedot (R8, O8)

**A12. Poisto kuukauden jälkeen**
- Given tilaus on luotu 4.12.2026 klo 11:00
- When poistotehtävä ajetaan 4.1.2027 klo 12:00
- Then tilaus poistuu kaikkine tietoineen (myös IP-osoite, laite ja sähköposti), riippumatta sen tilasta (R10, O11)

**A13. Raja-arvot**
- Given kävijä täyttää lomakkeen
- When nimi on 1 tai 100 merkkiä, puhelinnumero 5 tai 20 merkkiä, osoitteet 1 tai 200 merkkiä, lisätiedot 1000 merkkiä, henkilömäärä 1 tai 7 ja noutoaika on ma 4.1.2027 klo 14:00 tai ma 4.4.2027 klo 12:00
- Then tilaus luodaan (R1, R2, R3, O1)

**A14. HTML näkyy tekstinä**
- Given kävijä kirjoittaa lisätietoihin `<b>Kiire</b>`
- When SuperAdmin avaa tilauksen järjestelmässä tai sähköpostin
- Then teksti näkyy sellaisenaan (R1)

**A15. Mennyt noutoaika**
- Given Uuden tilauksen noutoaika ma 4.1.2027 klo 11:00 on mennyt
- When SuperAdmin avaa hallintalistan ja tilauksen
- Then tilauksessa näkyy varoitus menneestä noutoajasta, hyväksyntä ei ole tarjolla, ja SuperAdmin voi hylätä tilauksen, jolloin tilaaja saa sähköpostin (R12, R15)

### Hylkäykset

Hylkäys ei tallenna tilausta, ei lähetä sähköpostia eikä muuta olemassa olevaa tilausta.

| # | Given | When | Then | Sääntö |
|---|---|---|---|---|
| H1 | – | pakollinen kenttä puuttuu tai on pelkkiä välilyöntejä | hylätään: kenttä on pakollinen | R1 |
| H2 | – | sähköposti on muotoa `matti@` | hylätään: sähköposti on virheellinen | R1 |
| H3 | – | nimi 101, puhelinnumero 4 tai 21, osoite 201 tai lisätiedot 1001 merkkiä, tai puhelinnumerossa on kirjaimia | hylätään: kenttä on virheellinen | O1 |
| H4 | – | noutoaika on ma 4.1.2027 klo 11:59, klo 13:59 tai ma 4.4.2027 klo 12:01 | hylätään: noutoajan on oltava 2 tunnista 3 kuukauteen nykyhetkestä | R2 |
| H5 | – | henkilömäärä on 0, 8 tai 2,5 | hylätään: henkilömäärä on 1–7 | R3 |
| H6 | – | Mercedes on toivottu, ja henkilömäärä on 5 | hylätään: henkilömäärä ylittää toivotun auton paikat | R3 |
| H7 | Caddy siirretään huoltoon tai poistetaan, kun lomake on auki | kävijä lähettää tilauksen Caddy toivottuna | hylätään: toivottu auto ei ole tarjolla | C6 |
| H8 | Yksikään auto ei ole Käytössä | kävijä lähettää tilauksen ohi frontin | hylätään: kyytiä ei voi tilata lomakkeella | R3, O6 |
| H9 | – | suostumusta ei ole ruksattu | hylätään: henkilötietojen käsittely on hyväksyttävä | R9 |
| H10 | Samasta IP-osoitteesta on lähetetty 5 tilausta viimeisen tunnin aikana | lähetetään kuudes | hylätään: liian monta tilausta, yritä myöhemmin tai soita | R6 |
| H11 | Pyyntö tehdään ohi frontin | pyynnössä on mukana IP-osoite, laite, luontiaika, tila tai käsittelijä | annetut arvot ohitetaan | R5 |
| H12 | Käyttäjä on Admin | yrittää avata hallintalistan tai tilauksen, tai hyväksyä tai hylätä tilauksen | hylätään: ei oikeutta | R8, R11 |
| H13 | Käyttäjä ei ole kirjautunut | yrittää samaa kuin H12:ssa ohi frontin | hylätään: kirjautuminen vaaditaan | R8, R13 |
| H14 | Tilaus on Hyväksytty tai Hylätty | SuperAdmin yrittää hyväksyä tai hylätä sen | hylätään: tilaus on jo käsitelty | R8, R11 |
| H15 | Kaksi SuperAdminia päättää samasta Uudesta tilauksesta samaan aikaan | molemmat päätökset saapuvat | ensimmäinen jää voimaan, toinen hylätään: tilaus on jo käsitelty. Tilaaja saa yhden sähköpostin | R11 |
| H16 | – | SuperAdminin viesti on 1001 merkkiä | hylätään: viesti on liian pitkä | R14 |
| H17 | Tilausta ei ole tai se on poistettu (R10) | SuperAdmin avaa sen linkistä tai yrittää päättää siitä | hylätään: tilausta ei löydy | R8, R10 |
| H18 | Uuden tilauksen noutoaika on mennyt | SuperAdmin yrittää hyväksyä sen ohi frontin | hylätään: noutoaika on mennyt, tilauksen voi vain hylätä | R15 |

## Ei-tavoitteet

Tämä speksi ei kata seuraavia:

- Hinnan laskeminen ja maksaminen (vastaus A8). SuperAdmin voi kertoa hinnan viestissä (R14).
- Tiedon välittäminen kuljettajalle: SuperAdmin kertoo hyväksytystä kyydistä itse (vastaus A55).
- Kyydin merkitseminen vuoroon tai kalenteriin ([005](005-vuorokalenteri.md)).
- Tilauksen muokkaaminen, peruminen tai hyväksynnän peruminen.
- Tietosuojaselosteen teksti: asiakas kirjoittaa sen, ja lomake linkittää siihen (R9, ks. [specs.md](../specs.md)).
- Reitit ja statuskoodit (rajapinta.md), sähköpostipalvelun asetukset (asetukset.md) sekä lomakkeen ja sähköpostien ulkoasu (ui.md).

## Kysymykset ja vastaukset

Kirjoita vastaus Vastaus-sarakkeeseen; tyhjä = edetään oletuksella.

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A68 | Kuinka paljon etukäteen kyyti pitää tilata lomakkeella? R2 kieltää vain menneen ajan, joten nyt voisi tilata kyydin viiden minuutin päähän, vaikka SuperAdmin ei ehtisi nähdä tilausta. | Vähintään 2 tuntia ja enintään 3 kuukautta etukäteen. Lomake kertoo, että kiireellinen kyyti tilataan puhelimella. Rajat ovat asetuksia. | Oletus |
| A69 | Lähteekö tilaajalle heti lähetyksen jälkeen kuittaus sähköpostiin ("Pyyntösi on vastaanotettu")? | Ei. Tilaaja näkee kuittauksen sivulla, ja sähköposti lähtee vasta päätöksestä. | Oletus |
| A70 | Voiko SuperAdmin hyväksyä tilauksen, jonka noutoaika on jo mennyt? | Ei voi hyväksyä, mutta voi hylätä, jotta tilaaja saa tiedon. Hallintalista näyttää tällaisessa tilauksessa varoituksen. | Oletus |
| A71 | Ovatko kenttien pituudet (O1) sopivat? | Kyllä. | Oletus |

## Jäljitettävyys

| Sääntö | Kriteerit |
|---|---|
| R1 | A1, A3, A13, A14, H1, H2 |
| R2 | A13, H4 |
| R3 | A3, A4, A13, H5, H6, H8 |
| R4 | A1 |
| R5 | A1, H11 |
| R6 | H10 |
| R7 | A2, A9 |
| R8 | A6, A7, A11, H12, H13, H14, H17 |
| R9 | A1, H9 |
| R10 | A12, H17 |
| R11 | A6, A7, H12, H14, H15 |
| R12 | A6, A7, A10, A15 |
| R13 | A8, H13 |
| R14 | A6, H16 |
| R15 | A15, H18 |
| C6 | A3, A4, H7 |
| O1 (ei vielä domain-sääntöä) | A13, H3 |
