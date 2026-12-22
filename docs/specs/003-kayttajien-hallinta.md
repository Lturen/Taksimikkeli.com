# 003 – Käyttäjien hallinta

Lähteet: [Tilaus.md](../Tilaus.md), [Havainnot.md](../Havainnot.md), [Domain.md](../Domain.md). Kirjautuminen: [001](001-kirjautuminen.md). Tokenit: [002](002-tokenit-ja-uloskirjautuminen.md).

Tilaus: "super admin (työnantaja) voi sovelluksessa lisätä työnkekijöitä sähköposteineen sekä salasanoineen."

Merkinnät: pelkkä A1, A2… on hyväksymiskriteeri. Asiakkaan vastaukseen viitataan muodossa "vastaus A1".

## Tavoite

SuperAdmin lisää ja poistaa työntekijöitä ja asettaa heille tarvittaessa uuden salasanan. SuperAdmin voi myös korjata työntekijän nimen ja sähköpostin. Jokainen käyttäjä voi vaihtaa oman salasanansa, ja SuperAdmin myös oman sähköpostinsa.

## Oletukset

| # | Oletus | Tila |
|---|---|---|
| O1 | Poistetun käyttäjän sähköpostia ei voi käyttää uudelleen. | Vahvistettu (vastaus A15) |
| O2 | SuperAdmin kertoo salasanan työntekijälle itse. Sovellus ei lähetä sitä sähköpostilla. | Odottaa asiakkaan vahvistusta |
| O3 | Nimi on 1–100 merkkiä. | Odottaa asiakkaan vahvistusta |
| O4 | Käyttäjälista näkyy vain SuperAdminille. Siinä ovat nimi, sähköposti ja rooli aakkosjärjestyksessä nimen mukaan, ilman poistettuja käyttäjiä. | Odottaa asiakkaan vahvistusta |
| O5 | Kun käyttäjä vaihtaa oman salasanansa, kaikki vanhat refresh-tokenit mitätöidään (J9), mutta käytössä oleva laite saa heti uudet tokenit. Käyttäjä pysyy siis kirjautuneena vain sillä laitteella. | Päätetty |
| O6 | SuperAdmin vaihtaa oman salasanansa kuten muutkin, eli antamalla nykyisen salasanan (K6). Toiselle asettaminen (K5) ei koske omaa tiliä. | Päätetty |
| O7 | Poistettua käyttäjää ei voi palauttaa sovelluksessa. | Päätetty |
| O8 | SuperAdmin hallitsee sovelluksessa vain työntekijöitä (Admin). Toista SuperAdminia ei voi poistaa, eikä hänelle voi asettaa salasanaa. | Vahvistettu (vastaus A32) |
| O9 | SuperAdmin voi vaihtaa oman sähköpostinsa antamalla nykyisen salasanansa. Omaa nimeään tai toisen SuperAdminin tietoja hän ei voi muokata sovelluksessa. | Sähköpostin vaihto vahvistettu (asiakas 2026-12-18), muu päätetty |
| O10 | Sähköpostin muutos ei katkaise käyttäjän istuntoja. Seuraava kirjautuminen tehdään uudella sähköpostilla. | Päätetty |
| O11 | Väärä nykyinen salasana kasvattaa samaa laskuria kuin epäonnistunut kirjautuminen, ja oikea nollaa sen. Esto ei katkaise avoimia istuntoja. | Edetään oletuksella (vastaus A30) |

## Käyttäjätarinat

- SuperAdminina haluan lisätä uuden työntekijän, jotta hän pääsee katsomaan vuorojaan.
- SuperAdminina haluan poistaa työnsä lopettaneen työntekijän, jotta hän ei enää pääse sovellukseen.
- SuperAdminina haluan asettaa uuden salasanan työntekijälle, joka on unohtanut omansa.
- SuperAdminina haluan korjata työntekijän nimen tai sähköpostin, jotta tiedot pysyvät oikeina.
- SuperAdminina haluan vaihtaa oman sähköpostini, jotta voin kirjautua uudella osoitteella.
- Käyttäjänä haluan vaihtaa oman salasanani, jotta vain minä tiedän sen.

## Hyväksymiskriteerit

### Onnistuneet tilanteet

**A1. Työntekijän lisääminen**
- Given käyttäjä on SuperAdmin
- When hän lisää käyttäjän nimellä "Matti Virtanen", sähköpostilla `Matti@taksimikkeli.com` ja salasanalla "Taksi-2026"
- Then käyttäjä luodaan roolilla Admin, sähköposti tallennetaan muodossa `matti@taksimikkeli.com`, ja Matti voi kirjautua heti (K1, K5, K7)

**A2. Käyttäjälista**
- Given järjestelmässä on kaksi SuperAdminia, kaksi työntekijää ja yksi poistettu työntekijä
- When SuperAdmin avaa käyttäjälistan
- Then listalla on neljä käyttäjää ilman poistettua, eikä salasanoja tai niiden tiivisteitä näy (O4)

**A3. Työntekijän poisto**
- Given työntekijällä on yksi mennyt vuoro, yksi tuleva vuoro ja yksi blogipostaus
- When SuperAdmin poistaa työntekijän
- Then tuleva vuoro poistuu, mennyt vuoro säilyy hänen nimellään, blogipostaus säilyy blogissa (B6), ja työntekijä poistuu käyttäjälistalta (K8)

**A4. Poisto katkaisee pääsyn heti**
- Given työntekijä on kirjautuneena puhelimella
- When SuperAdmin poistaa hänet
- Then hänen refresh-tokeninsa mitätöidään, ja puhelimen seuraava pyyntö hylätään (K8, K10)

**A5. Oman salasanan vaihto**
- Given työntekijä on kirjautuneena puhelimella ja tietokoneella
- When hän vaihtaa salasanansa tietokoneella antamalla nykyisen ja uuden salasanan
- Then uusi salasana toimii ja vanha ei, tietokone pysyy kirjautuneena, ja puhelimen refresh-token mitätöidään (K6, J9, O5)

**A6. SuperAdmin asettaa uuden salasanan**
- Given työntekijä on unohtanut salasanansa
- When SuperAdmin asettaa hänelle uuden salasanan
- Then työntekijä voi kirjautua uudella salasanalla, vanha ei toimi, ja hänen vanhat refresh-tokeninsa on mitätöity (K5, J9)

**A7. Uusi salasana poistaa eston**
- Given työntekijän sähköposti on estetty viiden väärän yrityksen takia
- When SuperAdmin asettaa hänelle uuden salasanan
- Then työntekijä voi kirjautua sillä heti (J10)

**A8. SuperAdminin unohtunut salasana**
- Given SuperAdmin on unohtanut salasanansa, ja hänen sähköpostinsa on estetty
- When ylläpitäjä ajaa palvelimella salasanan vaihtavan komennon
- Then SuperAdmin voi kirjautua uudella salasanalla heti, ja hänen vanhat refresh-tokeninsa on mitätöity (K11, J9, J10)

**A9. Raja-arvot**
- Given SuperAdmin lisää käyttäjän
- When nimi on 1 tai 100 merkkiä ja salasana 8 tai 128 merkkiä
- Then käyttäjä luodaan (K3, O3)

**A10. Vuoro on kesken poistohetkellä**
- Given työntekijän vuoro on kello 8–16
- When SuperAdmin poistaa hänet kello 12
- Then vuoro säilyy kalenterissa hänen nimellään kello 8–16 (K8, vastaus A28)

**A11. Työntekijän tietojen muokkaus**
- Given työntekijä on kirjautuneena sähköpostilla `matti@taksimikkeli.com`
- When SuperAdmin vaihtaa hänen nimensä ja sähköpostikseen `matti.v@taksimikkeli.com`
- Then tiedot muuttuvat, työntekijä pysyy kirjautuneena, ja seuraava kirjautuminen onnistuu vain uudella sähköpostilla (K12, O10)

**A12. Oikea nykyinen salasana nollaa laskurin**
- Given käyttäjä on antanut väärän nykyisen salasanan 4 kertaa peräkkäin
- When hän vaihtaa salasanansa antamalla oikean nykyisen salasanan
- Then vaihto onnistuu ja laskuri nollautuu (J2, O11)

**A13. SuperAdmin vaihtaa oman sähköpostinsa**
- Given SuperAdmin on kirjautuneena
- When hän antaa uuden sähköpostin ja nykyisen salasanansa
- Then sähköposti muuttuu, hän pysyy kirjautuneena, ja seuraava kirjautuminen onnistuu vain uudella sähköpostilla (K13, O10)

### Hylkäykset

Hylkäys ei muuta mitään tietoja, paitsi että väärä nykyinen salasana (H12, H21) kasvattaa laskuria (J2).

| # | Given | When | Then | Sääntö |
|---|---|---|---|---|
| H1 | Käyttäjä on Admin | yrittää avata käyttäjälistan, lisätä, muokata tai poistaa käyttäjän tai asettaa toiselle salasanan | hylätään: ei oikeutta | K5, K12, O4 |
| H2 | Käyttäjä ei ole kirjautunut | yrittää samaa kuin H1:ssä tai vaihtaa salasanan | hylätään: kirjautuminen vaaditaan | K5, K6 |
| H3 | `matti@taksimikkeli.com` on käytössä | lisätään käyttäjä sähköpostilla `MATTI@taksimikkeli.com` | hylätään: sähköposti on jo käytössä | K1 |
| H4 | Käyttäjä `matti@taksimikkeli.com` on poistettu | lisätään käyttäjä samalla sähköpostilla | hylätään: sähköposti on jo käytössä | K1, O1 |
| H5 | – | lisätään käyttäjä sähköpostilla `matti@` | hylätään: sähköpostin muoto on virheellinen | K2 |
| H6 | – | nimi puuttuu, on pelkkiä välilyöntejä tai on 101 merkkiä | hylätään: nimi on virheellinen | O3 |
| H7 | – | uusi salasana on 7 tai 129 merkkiä (lisäys, asetus tai vaihto) | lomake hylkää ennen lähetystä: salasanan pituus on 8–128 merkkiä | K3 |
| H8 | Pyyntö tehdään ohi frontin | salasana ei ole 64 heksamerkin tiiviste | hylätään: virheellinen pyyntö | K3b |
| H9 | Pyyntö tehdään ohi frontin | lisäyspyynnössä on mukana rooli SuperAdmin | annettu rooli ohitetaan, ja käyttäjä saa roolin Admin | K7 |
| H10 | Käyttäjä on SuperAdmin | yrittää poistaa itsensä tai toisen SuperAdminin | hylätään: SuperAdminia ei voi poistaa | K9 |
| H11 | Käyttäjä on SuperAdmin | yrittää asettaa itselleen salasanan ilman nykyistä salasanaa | hylätään: vaihda oma salasana antamalla nykyinen | K5, K6, O6 |
| H12 | Käyttäjä vaihtaa omaa salasanaansa | nykyinen salasana on väärin | hylätään: nykyinen salasana on väärin, ja istunnot pysyvät voimassa | K6, J2 |
| H13 | Käyttäjää ei ole tai hänet on jo poistettu | poistetaan hänet, muokataan hänen tietojaan tai asetetaan salasana | hylätään: käyttäjää ei löydy | K5, K8, K12 |
| H14 | Sama uusi sähköposti lähetetään kahdessa samanaikaisessa lisäyksessä | molemmat saapuvat | toinen onnistuu, toinen hylätään: sähköposti on jo käytössä | K1 |
| H15 | Vuorojen poisto epäonnistuu kesken käyttäjän poiston | – | mitään ei muuteta: käyttäjä, tokenit ja vuorot jäävät ennalleen | K8 |
| H16 | Käyttäjä on SuperAdmin | yrittää asettaa toiselle SuperAdminille salasanan | hylätään: ei oikeutta | K5, O8 |
| H17 | Käyttäjä on SuperAdmin | yrittää muokata omaa nimeään tai toisen SuperAdminin nimeä tai sähköpostia | hylätään: ei oikeutta | K12, K13, O9 |
| H18 | `liisa@taksimikkeli.com` on käytössä tai poistetulla käyttäjällä | vaihdetaan Matin sähköpostiksi `Liisa@taksimikkeli.com` | hylätään: sähköposti on jo käytössä | K1, K12 |
| H19 | – | muokataan työntekijän sähköpostiksi `matti@` tai nimeksi pelkkiä välilyöntejä | hylätään: sähköpostin muoto tai nimi on virheellinen | K2, K12, O3 |
| H20 | Käyttäjä on antanut väärän nykyisen salasanan 5 kertaa peräkkäin kello 10:00 | hän yrittää vaihtaa salasanan oikealla nykyisellä tai kirjautua kello 10:14 | hylätään: liian monta yritystä, yritä myöhemmin uudelleen. Avoimet istunnot pysyvät voimassa | J2, K6, O11 |
| H21 | SuperAdmin vaihtaa omaa sähköpostiaan | nykyinen salasana puuttuu tai on väärin | hylätään, eikä sähköposti muutu. Väärä salasana kasvattaa laskuria | K13, J2 |
| H22 | SuperAdmin vaihtaa omaa sähköpostiaan | uusi sähköposti on jo käytössä (myös poistetulla käyttäjällä) tai sen muoto on virheellinen | hylätään: sähköposti on jo käytössä tai sen muoto on virheellinen | K1, K2, K13 |
| H23 | Käyttäjä on Admin | yrittää vaihtaa oman sähköpostinsa | hylätään: ei oikeutta. SuperAdmin vaihtaa sen (A11) | K12, K13 |

## Ei-tavoitteet

Tämä speksi ei kata seuraavia:

- Itserekisteröityminen ja "unohdin salasanani" -linkki.
- SuperAdminin luominen ([001](001-kirjautuminen.md), K7) ja roolin vaihto.
- Poistetun käyttäjän palautus ja henkilötietojen lopullinen poisto.
- Vuorojen hallinta (005).
- Reitit ja statuskoodit (rajapinta.md) sekä lomakkeiden ulkoasu (ui.md).

## Kysymykset ja vastaukset

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A28 | Mitä tapahtuu vuorolle, joka on kesken, kun kuljettaja poistetaan? K8 mainitsee vain menneet ja tulevat vuorot. | Vuoro jää kalenteriin sellaisenaan, koska se on jo alkanut (vrt. V9). Täsmennetään sääntöön K8. | Edetään oletuksella (2026-12-18) |
| A29 | Voiko SuperAdmin muokata kuljettajan nimeä ja sähköpostia (esim. kirjoitusvirhe tai uusi sukunimi)? Nyt sille ei ole sääntöä. | Kyllä. Lisätään uusi sääntö K12 ja kriteerit tähän speksiin. | Edetään oletuksella (2026-12-18) |
| A30 | Lasketaanko väärä nykyinen salasana (H12) samaan viiden yrityksen rajaan kuin kirjautuminen? Muuten avoimeksi jääneellä koneella voi arvailla salasanaa rajatta. | Kyllä. Laajennetaan sääntöä J2 ja lisätään kriteeri tähän speksiin. | Edetään oletuksella (2026-12-18) |

## Jäljitettävyys

| Sääntö | Kriteerit |
|---|---|
| K1 | A1, H3, H4, H14, H18, H22 |
| K2 | H5, H19, H22 |
| K3 | A9, H7 |
| K3b | H8 |
| K5 | A1, A6, H1, H2, H11, H13, H16 |
| K6 | A5, H2, H11, H12, H20 |
| K7 | A1, H9 |
| K8 | A3, A4, A10, H13, H15 |
| K9 | H10 |
| K10 | A4 |
| K11 | A8 |
| K12 | A11, H1, H13, H17, H18, H19, H23 |
| K13 | A13, H17, H21, H22, H23 |
| J2 | A12, H12, H20, H21 |
| J9 | A5, A6, A8 |
| J10 | A7, A8 |
| O3 (ei vielä domain-sääntöä) | A9, H6, H19 |
| O4 (ei vielä domain-sääntöä) | A2, H1 |
