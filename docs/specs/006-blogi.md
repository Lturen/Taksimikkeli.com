# 006 – Blogi

Lähteet: [Tilaus.md](../Tilaus.md), [Havainnot.md](../Havainnot.md), [Domain.md](../Domain.md), [arkkitehtuuri.md](../arkkitehtuuri.md) (hakukonenäkyvyys, vastaukset A79 ja A88–A90). Julkinen sivusto: [010](010-julkinen-sivusto-ja-kieli.md).

Tilaus: "Sovelluksen frontissa pitää olla blogi osio navissa, johon kuljettajat voivat tehdä blogi postauksia työn ohella, postaukseen voidaan laittaa kuva, sekä tekstiä, muttei kuva ole pakollinen." (kirjoitusasu korjattu)

Merkinnät: pelkkä A1, A2… on hyväksymiskriteeri. Asiakkaan vastaukseen viitataan muodossa "vastaus A1".

## Tavoite

Työntekijät ja SuperAdmin julkaisevat hallintasivuilla blogipostauksia, joissa on teksti ja halutessa yksi kuva. Kuka tahansa voi lukea niitä yrityksen verkkosivustolla kirjautumatta.

## Oletukset

| # | Oletus | Tila |
|---|---|---|
| O1 | Postaus näkyy sivustolla heti, kun se julkaistaan. Luonnoksia tai SuperAdminin ennakkohyväksyntää ei ole. | Odottaa asiakkaan vahvistusta |
| O2 | Blogin etusivulla on 10 postausta sivua kohti, uusin ensin. | Odottaa asiakkaan vahvistusta |
| O3 | Otsikon ja sisällön alusta ja lopusta poistetaan välilyönnit ja tyhjät rivit. Muut rivinvaihdot säilyvät. | Päätetty |
| O4 | Postauksessa on enintään yksi kuva. Muokatessa kuvan voi vaihtaa tai poistaa. | Päätetty |
| O5 | Postauksessa näkyvät yrityksen nimi tai kirjoittajan oma nimi hänen valintansa mukaan (B10), julkaisuaika sekä muokkausaika, jos postausta on muokattu. Oletuksena näkyy yrityksen nimi. Sähköposti ei näy koskaan. | Vahvistettu (asiakas 2026-12-18) |
| O9 | Oman nimen valinta tarkoittaa käyttäjän koko nimeä järjestelmässä. | Päätetty |
| O6 | Postaus näytetään samalla kielellä, jolla se on kirjoitettu, myös kun sivuston kieli on englanti. | Vahvistettu (vastaus A21) |
| O7 | 15 MB on 15 × 1024 × 1024 tavua, ja raja sisältyy sallittuun kokoon. Raja koskee alkuperäistä tiedostoa ennen muunnosta (B8). | Vahvistettu (vastaus A104) |
| O8 | Jos vanhan kuvatiedoston poisto levyltä epäonnistuu, postauksen poisto tai muokkaus onnistuu silti, ja virhe kirjataan lokiin. | Päätetty |
| O10 | Postauksella on oma osoite `/blogi/<osoitetunnus>`, joka muodostetaan otsikosta eikä muutu muokatessa (B12). | Vahvistettu (vastaus A89) |
| O11 | Kirjoittaja valitsee postauksen kielen, oletus suomi. Postaus näkyy kummankin kielen polulla, ja `canonical` osoittaa kirjoituskielen polkuun (B13). | Vahvistettu (vastaus A89) |
| O12 | Kuva tallennetaan WebP:nä enintään 1600 px leveänä, ja tiedosto nimetään postauksen osoitetunnuksesta (B8, B11). | Vahvistettu (vastaukset A88 ja A90) |

## Käyttäjätarinat

- Työntekijänä haluan julkaista postauksen puhelimella työn ohella, jotta voin kertoa työpäivästäni.
- Työntekijänä haluan korjata oman postaukseni, jos siihen jäi virhe.
- Työntekijänä haluan julkaista postauksen yrityksen nimellä, jottei oma nimeni näy verkossa.
- SuperAdminina haluan poistaa sopimattoman postauksen, jotta se ei näy yrityksen sivuilla.
- Kävijänä haluan lukea blogia, jotta tutustun yritykseen.

## Hyväksymiskriteerit

### Onnistuneet tilanteet

**A1. Postaus ilman kuvaa**
- Given Matti on kirjautunut
- When hän julkaisee postauksen, jossa on otsikko ja sisältö
- Then postaus näkyy blogissa ensimmäisenä yrityksen nimellä ja julkaisuaikana nykyhetki. Kirjoittajaksi tallennetaan Matti (B1, B3, B5, B10, O1)

**A2. Postaus kuvan kanssa**
- Given Matti on kirjautunut
- When hän julkaisee postauksen, jossa on 3 MB:n JPEG-kuva
- Then postaus ja kuva näkyvät blogissa (B2)

**A3. Kävijä lukee blogia**
- Given blogissa on 12 postausta
- When kävijä avaa blogin kirjautumatta
- Then hän näkee 10 uusinta postausta uusin ensin ja loput 2 seuraavalla sivulla (B6, O2)

**A4. Tyhjä blogi**
- Given blogissa ei ole postauksia
- When kävijä avaa blogin
- Then hän näkee tekstin, ettei postauksia vielä ole (B6)

**A5. Oman postauksen muokkaus**
- Given Matti on julkaissut postauksen eilen
- When hän muuttaa sen otsikkoa tänään
- Then otsikko muuttuu ja muokkausaika tulee näkyviin. Julkaisuaika, kirjoittaja ja paikka listalla eivät muutu (B4, B5)

**A6. Kuvan vaihto**
- Given Matin postauksessa on kuva
- When hän vaihtaa sen toiseen kuvaan
- Then uusi kuva näkyy, ja vanha kuvatiedosto poistuu levyltä (B7, O4)

**A7. Kuvan poisto**
- Given Matin postauksessa on kuva
- When hän poistaa kuvan muokkauksessa
- Then postaus säilyy ilman kuvaa, ja kuvatiedosto poistuu levyltä (B2, B7, O4)

**A8. Oman postauksen poisto**
- Given Matin postauksessa on kuva
- When hän poistaa postauksen
- Then postaus poistuu blogista ja kuvatiedosto levyltä (B4, B7)

**A9. SuperAdmin poistaa toisen postauksen**
- Given Matti on julkaissut postauksen
- When SuperAdmin poistaa sen
- Then postaus poistuu blogista (B4)

**A10. Poistetun työntekijän postaus**
- Given Matti on julkaissut postauksen omalla nimellään, ja hänet on poistettu järjestelmästä
- When kävijä avaa postauksen
- Then postaus näkyy edelleen Matin nimellä, ja SuperAdmin voi poistaa sen (B4, B6)

**A11. HTML näkyy tekstinä**
- Given Matti on kirjautunut
- When hän julkaisee postauksen, jonka sisältönä on `<script>alert(1)</script>`
- Then teksti näkyy blogissa sellaisenaan, eikä mitään suoriteta (B1)

**A12. Rivinvaihdot säilyvät**
- Given Matti on kirjautunut
- When hän julkaisee postauksen, jossa on kaksi kappaletta
- Then kappaleet näkyvät blogissa erillisinä (B1, O3)

**A13. Raja-arvot**
- Given Matti on kirjautunut
- When otsikko on 1 tai 150 merkkiä, sisältö 1 tai 10 000 merkkiä ja kuva tasan 15 MB
- Then postaus julkaistaan (B1, B2, O7)

**A14. Oma nimi näkyviin ja piiloon**
- Given Matti on julkaissut postauksen yrityksen nimellä
- When hän muokkaa sitä ja valitsee oman nimensä näyttämisen
- Then sivustolla näkyy "Matti Virtanen", ja valinnan poistaminen palauttaa yrityksen nimen (B4, B10)

**A15. Kirjautuneet näkevät kirjoittajan**
- Given Matti on julkaissut postauksen yrityksen nimellä
- When SuperAdmin avaa postausten hallintalistan
- Then hän näkee, että kirjoittaja on Matti (B10)

**A16. Piilotiedot poistetaan**
- Given Matti on ottanut puhelimella pystykuvan, jossa on sijaintitieto
- When hän julkaisee sen postauksessa
- Then julkaistussa tiedostossa ei ole sijaintia eikä muita piilotietoja, ja kuva näkyy oikein päin (B8)

**A17. Kuvan kuvausteksti**
- Given Matti lisää postaukseen kuvan
- When hän antaa sille 150 merkin kuvaustekstin tai jättää sen tyhjäksi
- Then postaus julkaistaan molemmissa tapauksissa, ja ruudunlukija lukee annetun tekstin (B9)

**A18. Postauksen osoite**
- Given Matti kirjoittaa postauksen otsikolla "Uusi Mersu kalustoon!"
- When hän julkaisee sen
- Then postauksen osoite on `/blogi/uusi-mersu-kalustoon`, ja blogin etusivu linkittää siihen (B12, O10)

**A19. Osoite ei muutu**
- Given postauksen osoite on `/blogi/uusi-mersu-kalustoon`
- When Matti muuttaa otsikoksi "Uusi Mercedes kalustoon"
- Then otsikko muuttuu, mutta osoite pysyy samana (B12, O10)

**A20. Sama otsikko**
- Given postaus `/blogi/talvirenkaat-vaihdettu` on olemassa
- When Liisa julkaisee postauksen samalla otsikolla
- Then postaus julkaistaan osoitteeseen `/blogi/talvirenkaat-vaihdettu-2` (B12)

**A21. Kuva nimetään postauksen mukaan**
- Given Matti liittää postaukseen "Uusi Mersu kalustoon!" puhelimen kuvan `IMG_2041.jpg`, joka on 4000 px leveä
- When hän julkaisee postauksen
- Then kuvan osoite on `/kuvat/blogi/uusi-mersu-kalustoon.webp`, kuva on WebP-muodossa ja 1600 px leveä, eikä alkuperäistä nimeä näy missään (B8, B11, O12)

**A22. Vaihdettu kuva saa uuden nimen**
- Given postauksen kuva on `uusi-mersu-kalustoon.webp`
- When Matti vaihtaa kuvan
- Then uuden kuvan nimi on `uusi-mersu-kalustoon-2.webp`, ja vanha tiedosto poistuu levyltä (B7, B11)

**A23. Englanninkielinen postaus**
- Given Liisa valitsee kieleksi englannin ja julkaisee postauksen "Airport rides in winter"
- When kävijä avaa sen osoitteesta `/blogi/airport-rides-in-winter`
- Then teksti on englanniksi, ja sivun `canonical` osoittaa osoitteeseen `/en/blogi/airport-rides-in-winter` (B13, O11)

### Hylkäykset

Hylkäys ei muuta postausta eikä jätä levylle uutta kuvatiedostoa.

| # | Given | When | Then | Sääntö |
|---|---|---|---|---|
| H1 | Käyttäjä ei ole kirjautunut | yrittää julkaista, muokata tai poistaa postauksen | hylätään: kirjautuminen vaaditaan | B3, B4 |
| H2 | Matti on julkaissut postauksen | Liisa (Admin) yrittää muokata tai poistaa sen | hylätään: ei oikeutta | B4 |
| H3 | Matti on julkaissut postauksen | SuperAdmin yrittää muokata sitä | hylätään: ei oikeutta. SuperAdmin voi vain poistaa sen | B4 |
| H4 | – | otsikko puuttuu, on pelkkiä välilyöntejä tai on 151 merkkiä | hylätään: otsikko on virheellinen | B1 |
| H5 | – | sisältö puuttuu, on pelkkiä välilyöntejä tai on 10 001 merkkiä | hylätään: sisältö on virheellinen | B1 |
| H6 | – | kuva on yhden tavun yli 15 MB | hylätään: kuva on enintään 15 MB | B2 |
| H7 | – | kuva on GIF, SVG tai PDF | hylätään: sallitut tyypit ovat JPEG, PNG ja WebP | B2 |
| H8 | – | tekstitiedosto on nimetty `kuva.jpg` | hylätään: sallitut tyypit ovat JPEG, PNG ja WebP | B2 |
| H9 | – | lähetetään kaksi kuvaa | hylätään: postauksessa voi olla yksi kuva | B2, O4 |
| H10 | Pyyntö tehdään ohi frontin | pyynnössä on mukana toisen käyttäjän Id kirjoittajana tai oma julkaisuaika | annetut arvot ohitetaan; kirjoittaja on kirjautunut käyttäjä ja aika palvelimen kellosta | B5 |
| H11 | Postausta ei ole tai se on poistettu | avataan, muokataan tai poistetaan se | hylätään: postausta ei löydy | B4, B6 |
| H12 | Kuvan tallennus levylle epäonnistuu | julkaistaan postaus kuvan kanssa | hylätään: kuvan tallennus epäonnistui. Postausta ei luoda ilman kuvaa kirjoittajan tietämättä | B2 |
| H13 | Matti on julkaissut postauksen yrityksen nimellä | kävijä hakee postauksen ohi frontin | vastauksessa on vain yrityksen nimi, ei Matin nimeä eikä Id:tä | B10 |
| H14 | – | kuvan kuvausteksti on 151 merkkiä, tai se annetaan ilman kuvaa | hylätään: kuvausteksti on virheellinen | B9 |
| H15 | Piilotietojen poisto epäonnistuu, esim. kuvatiedosto on rikki | julkaistaan postaus kuvan kanssa | hylätään: kuvaa ei voi käsitellä. Kuvaa ei julkaista piilotietojen kanssa | B8 |
| H16 | – | postauksen kieleksi annetaan muu kuin suomi tai englanti | hylätään: kieli on virheellinen | B13 |
| H17 | – | kävijä avaa osoitteen `/blogi/ei-ole-olemassa` | sivua ei löydy, status 404 | B12 |

## Ei-tavoitteet

Tämä speksi ei kata seuraavia:

- Luonnokset, ajastettu julkaisu ja ennakkohyväksyntä.
- Kommentit, tykkäykset, avainsanat ja haku.
- Useampi kuva, videot ja tekstin muotoilu (lihavointi, linkit).
- Postauksen kääntäminen toiselle kielelle (vastaus A21).
- Palveluiden kuvat ([007](007-palvelut.md)), jotka käyttävät samaa kuvatallennusta.
- Reitit ja statuskoodit (rajapinta.md) sekä ulkoasu (ui.md).

## Kysymykset ja vastaukset

Kaikkiin on vastattu 2026-12-18.

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A50 | Poistetaanko kuvasta sijaintitieto ja muut piilotiedot ennen julkaisua? Puhelimella otetussa kuvassa voi olla tarkka kuvauspaikka, esim. asiakkaan kotipiha. | Kyllä, aina. Lisätään sääntö B8, joka koskee myös palveluiden kuvia. | Kyllä, poistetaan turha data |
| A51 | Lisätäänkö kuvalle lyhyt kuvausteksti näkövammaisten ruudunlukijoita varten? | Kyllä, vapaaehtoinen kenttä, enintään 150 merkkiä. | Kyllä |

## Jäljitettävyys

| Sääntö | Kriteerit |
|---|---|
| B1 | A1, A11, A12, A13, H4, H5 |
| B2 | A2, A7, A13, H6, H7, H8, H9, H12 |
| B3 | A1, H1 |
| B4 | A5, A8, A9, A10, A14, H1, H2, H3, H11 |
| B5 | A1, A5, H10 |
| B6 | A3, A4, A10, H11 |
| B7 | A6, A7, A8, A22 |
| B8 | A16, A21, H15 |
| B9 | A17, H14 |
| B10 | A1, A14, A15, H13 |
| B11 | A21, A22 |
| B12 | A18, A19, A20, H17 |
| B13 | A23, H16 |
