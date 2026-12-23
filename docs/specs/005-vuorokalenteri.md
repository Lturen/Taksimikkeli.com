# 005 – Vuorokalenteri

Lähteet: [Tilaus.md](../Tilaus.md), [Havainnot.md](../Havainnot.md), [Domain.md](../Domain.md). Käyttäjät: [003](003-kayttajien-hallinta.md). Autot: [004](004-autot.md). Muistiinpanot: [011](011-muistiinpanot.md).

Tilaus: "Sovelluksessa on oltava kalenteri, johon voidaan merkata työntekijöiden vuoroja."

Merkinnät: pelkkä A1, A2… on hyväksymiskriteeri. Asiakkaan vastaukseen viitataan muodossa "vastaus A1".

## Tavoite

SuperAdmin merkitsee kalenteriin, kuka ajaa, mitä autoa ja milloin. Kaikki kirjautuneet näkevät kaikkien vuorot. Sama auto tai kuljettaja ei voi olla kahdessa vuorossa yhtä aikaa.

Vuoro on **tuleva** ennen alkuaan, **kesken** alkuhetkestä päättymishetkeen ja **päättynyt** päättymishetkestä alkaen.

## Oletukset

| # | Oletus | Tila |
|---|---|---|
| O1 | Ajat näytetään ja syötetään Suomen aikana (Europe/Helsinki), myös kesä- ja talviajan vaihtuessa. Kesto lasketaan todellisina tunteina. | Päätetty |
| O2 | Ajat ovat minuutin tarkkuudella. Vuoron voi aloittaa tai päättää kuluvaan minuuttiin, jolloin kesken päivän tehty kuljettajan vaihto onnistuu ilman taukoa. | Päätetty |
| O3 | Nykyhetki luetaan palvelimen kellosta. | Päätetty |
| O4 | Vuoro voi jatkua keskiyön yli. Se on yksi vuoro, joka näkyy molemmilla päivillä. | Päätetty |
| O5 | Tulevan vuoron kaikkia tietoja voi muokata. Muokattu vuoro tarkistetaan samoilla säännöillä kuin uusi. | Päätetty |
| O6 | Jos tulevan vuoron auto on Huollossa, vuoron muokkaus onnistuu vasta, kun siihen vaihdetaan käytössä oleva auto. Kesken olevan vuoron päättymisaikaa voi muuttaa, vaikka auto olisi Huollossa. | Päätetty |
| O7 | Vuoron enimmäiskesto on 24 h ja kalenterihaun enimmäisväli 62 päivää. | Odottaa asiakkaan vahvistusta |
| O8 | Kuljettaja ei saa ilmoitusta uudesta tai muuttuneesta vuorosta. | Vahvistettu (vastaus A18) |

## Käyttäjätarinat

- SuperAdminina haluan merkitä työntekijälle vuoron ja auton, jotta kaikki tietävät, kuka ajaa.
- SuperAdminina haluan merkitä vuoron myös itselleni, koska ajan itsekin.
- SuperAdminina haluan päättää vuoron kesken, jotta toinen kuljettaja voi jatkaa, jos joku sairastuu.
- Työntekijänä haluan nähdä omat ja muiden vuorot, jotta voin suunnitella viikkoni.

## Hyväksymiskriteerit

Esimerkeissä nykyhetki on ma 4.1.2027 kello 12:00, ellei toisin sanota.

### Onnistuneet tilanteet

**A1. Vuoron lisääminen**
- Given käyttäjä on SuperAdmin, ja Matti ja Mercedes ovat vapaita
- When hän lisää Matille vuoron Mercedeksellä ti 8–16
- Then vuoro luodaan, ja sen luojaksi tallennetaan SuperAdmin (V4, V5)

**A2. SuperAdmin ajaa itse**
- Given käyttäjä on SuperAdmin
- When hän lisää vuoron itselleen
- Then vuoro luodaan (V4, vastaus A36)

**A3. Kaksi autoa yhtä aikaa**
- Given Matilla on vuoro Mercedeksellä ti 8–16
- When SuperAdmin lisää Liisalle vuoron Caddylla ti 8–16
- Then vuoro luodaan (V2, V3)

**A4. Vuoronvaihto**
- Given Matilla on vuoro Mercedeksellä ti 8–16
- When SuperAdmin lisää Liisalle vuoron Mercedeksellä ti 16–24
- Then vuoro luodaan, koska vuorot eivät ole päällekkäin (V8)

**A5. Yövuoro**
- Given käyttäjä on SuperAdmin
- When hän lisää vuoron ti 22 – ke 06
- Then yksi vuoro luodaan, ja se näkyy kalenterissa tiistaina ja keskiviikkona (V1, O4)

**A6. Keston raja-arvo**
- Given käyttäjä on SuperAdmin
- When hän lisää vuoron ti 8 – ke 8 (tasan 24 h)
- Then vuoro luodaan (V1)

**A7. Tulevan vuoron muokkaus**
- Given Matilla on vuoro ti 8–16
- When SuperAdmin vaihtaa sen ajaksi ti 10–18 ja kuljettajaksi Liisan
- Then vuoro muuttuu, eikä vuoron oma vanha aika aiheuta päällekkäisyyttä (V2, V3, O5)

**A8. Kuljettaja sairastuu kesken vuoron**
- Given Matilla on vuoro Mercedeksellä ma 8–16, ja kello on 12:00
- When SuperAdmin päättää vuoron kello 12:00 ja lisää Liisalle vuoron Mercedeksellä ma 12–16
- Then molemmat onnistuvat, ja kalenterissa näkyvät Matin vuoro 8–12 ja Liisan vuoro 12–16 (V8, V9, O2, vastaus A37)

**A9. Kesken olevan vuoron jatkaminen**
- Given Matilla on vuoro ma 8–16, eikä hänellä tai autolla ole muuta vuoroa
- When SuperAdmin siirtää päättymisajan kello 18:aan
- Then vuoro päättyy kello 18 (V9)

**A10. Tulevan vuoron poisto**
- Given tulevaan vuoroon on liitetty muistiinpano
- When SuperAdmin poistaa vuoron
- Then vuoro poistuu kalenterista, ja muistiinpano säilyy ilman vuoroa (V5, M7)

**A11. Työntekijä katsoo kalenteria**
- Given käyttäjä on Admin
- When hän avaa kalenterin
- Then hän näkee kaikkien vuorot: kuljettajan nimen, auton, ajat, lisätiedon sekä vuoroihin ja päiviin liitetyt muistiinpanot (V6, M4)

**A12. Aikavälin reunat**
- Given vuoro on su 22 – ma 06
- When kalenterista haetaan maanantai
- Then vuoro on mukana, koska se leikkaa haettua aikaväliä (V8)

**A13. Haun enimmäisväli**
- Given käyttäjä on kirjautunut
- When hän hakee 62 päivän vuorot
- Then vuorot palautetaan (V7)

**A14. Huollossa olevan auton vuorot**
- Given Mercedes on Huollossa, ja sillä on vuoro ti 8–16
- When SuperAdmin avaa kalenterin
- Then vuorossa on varoitus, ja varoitus poistuu, kun hän vaihtaa vuoroon Caddyn (C4, O6)

**A15. Autot nyt ajossa**
- Given Mercedeksellä on vuoro kesken, ja Caddy on Huollossa
- When kirjautunut käyttäjä avaa kalenterin
- Then Mercedes näkyy ajossa olevana kuljettajan nimellä, ja Caddy näkyy huollossa olevana (V6)

### Hylkäykset

Hylkäys ei muuta mitään tietoja.

| # | Given | When | Then | Sääntö |
|---|---|---|---|---|
| H1 | Käyttäjä on Admin | yrittää lisätä, muokata tai poistaa vuoron, myös omansa | hylätään: ei oikeutta | V5 |
| H2 | Käyttäjä ei ole kirjautunut | yrittää avata kalenterin tai muuttaa vuoroja | hylätään: kirjautuminen vaaditaan | V5, V6 |
| H3 | Mercedeksellä on vuoro ti 8–16 | lisätään toinen vuoro Mercedekselle ti 15:59–20 | hylätään: auto on jo vuorossa | V2 |
| H4 | Matilla on vuoro Mercedeksellä ti 8–16 | lisätään Matille vuoro Caddylla ti 12–20 | hylätään: kuljettaja on jo vuorossa | V3 |
| H5 | – | vuoron alku on sama kuin loppu tai sen jälkeen | hylätään: alun on oltava ennen loppua | V1 |
| H6 | – | vuoron kesto on 24 h 1 min | hylätään: vuoro on enintään 24 tuntia | V1 |
| H7 | – | kuljettaja tai auto puuttuu | hylätään: kenttä on pakollinen | V4 |
| H8 | Kuljettaja tai auto on poistettu | lisätään sille vuoro | hylätään: kuljettajaa tai autoa ei löydy | V4 |
| H9 | Auto on Huollossa | lisätään sille vuoro tai vaihdetaan se tulevaan vuoroon | hylätään: auto on huollossa | V4, C4 |
| H10 | Kello on 12:00 | lisätään vuoro alkamaan kello 11:59 tai siirretään tuleva vuoro alkamaan silloin | hylätään: vuoro ei voi alkaa menneisyydessä | V9 |
| H11 | Vuoro on kesken | muutetaan sen alkua, kuljettajaa, autoa tai lisätietoa | hylätään: kesken olevasta vuorosta voi muuttaa vain päättymisaikaa | V9 |
| H12 | Vuoro on kesken, ja kello on 12:00 | siirretään päättyminen kello 11:59:ään | hylätään: päättymisaika ei voi olla menneisyydessä | V9 |
| H13 | Vuoro on kesken, ja autolla tai kuljettajalla on seuraava vuoro kello 16 alkaen | siirretään päättyminen kello 17:ään | hylätään: auto tai kuljettaja on jo vuorossa | V2, V3 |
| H14 | Vuoro on kesken | siirretään päättymistä niin, että kesto ylittää 24 h | hylätään: vuoro on enintään 24 tuntia | V1 |
| H15 | Vuoro on kesken | poistetaan vuoro | hylätään: alkanutta vuoroa ei voi poistaa | V9 |
| H16 | Vuoro on päättynyt | muokataan tai poistetaan vuoro | hylätään: päättynyttä vuoroa ei voi muuttaa | V9 |
| H17 | Kaksi SuperAdminia lisää samalle autolle päällekkäiset vuorot yhtä aikaa | molemmat pyynnöt saapuvat | toinen onnistuu, toinen hylätään: auto on jo vuorossa | V2 |
| H18 | – | haetaan 63 päivän vuorot | hylätään: aikaväli on enintään 62 päivää | V7 |
| H19 | Vuoroa ei ole | muokataan tai poistetaan se | hylätään: vuoroa ei löydy | V5 |
| H20 | – | vuoron lisätieto on 501 merkkiä | hylätään: lisätieto on liian pitkä | V10 |

## Ei-tavoitteet

Tämä speksi ei kata seuraavia:

- Muistiinpanojen kirjoittaminen ([011](011-muistiinpanot.md)). Tässä ne vain näytetään.
- Työntekijän poiston vaikutus vuoroihin ([003](003-kayttajien-hallinta.md)).
- Kyytitilauksen käsittely: ilmoitus lähtee SuperAdmineille vuoroista riippumatta ([009](009-kyytitilaus.md)).
- Toistuvat vuorot ja viikon kopiointi (vastaus A48) sekä työtuntien laskenta (vastaus A49).
- Päättyneen vuoron korjaaminen toteutuneiden aikojen mukaan (V9).
- Vuoronvaihtopyynnöt, lomat ja työaikalain lepoaikojen valvonta.
- Vuorojen vienti puhelimen kalenteriin.
- Reitit ja statuskoodit (rajapinta.md) sekä kalenterin ulkoasu, esim. viikko- ja kuukausinäkymä (ui.md).

## Kysymykset ja vastaukset

Kaikkiin on vastattu 2026-12-18.

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A48 | Tarvitaanko toistuvia vuoroja tai viikon kopiointi seuraavalle viikolle? | Ei ensimmäisessä versiossa. Vuorot lisätään yksi kerrallaan. | Ei |
| A49 | Pitääkö sovelluksen laskea työntekijän tunnit esim. palkanlaskentaa varten? | Ei ensimmäisessä versiossa. | Ei |

## Jäljitettävyys

| Sääntö | Kriteerit |
|---|---|
| V1 | A5, A6, H5, H6, H14 |
| V2 | A3, A7, H3, H13, H17 |
| V3 | A3, A7, H4, H13 |
| V4 | A1, A2, H7, H8, H9 |
| V5 | A1, A10, H1, H2, H19 |
| V6 | A11, A15, H2 |
| V7 | A13, H18 |
| V8 | A4, A8, A12 |
| V9 | A8, A9, H10, H11, H12, H15, H16 |
| V10 | H20 |
| C4 | A14, H9 |
| M4, M7 | A10, A11 |
