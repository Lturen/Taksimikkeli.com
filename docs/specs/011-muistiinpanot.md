# 011 – Muistiinpanot

Lähteet: [Havainnot.md](../Havainnot.md) (asiakkaan lisäykset), [Domain.md](../Domain.md) (A34, A35). Autot: [004](004-autot.md). Vuorot ja kalenteri: [005](005-vuorokalenteri.md).

Asiakkaan vastaus A35: "Voi liittyä autoihin, vuoroihin, mihin vain."

Merkinnät: pelkkä A1, A2… on hyväksymiskriteeri. Asiakkaan vastaukseen viitataan muodossa "vastaus A1".

## Tavoite

Kirjautuneet käyttäjät jättävät toisilleen sisäisiä muistiinpanoja, esim. "Mersun vasen takarengas pehmeä" tai "Huomenna tienristeys suljettu". Muistiinpanon voi liittää autoon, vuoroon tai päivään, jolloin se näkyy siellä, missä siitä on hyötyä. Muistiinpanot näkyvät vain hallintasivuilla, eivät sivuston kävijöille.

## Oletukset

| # | Oletus | Tila |
|---|---|---|
| O1 | Tekstilaatikko on valmiiksi iso, eikä se vasta kasva kirjoitettaessa. | Vahvistettu (asiakkaan lisäys, Havainnot.md) |
| O2 | Sisällön alusta ja lopusta poistetaan välilyönnit ja tyhjät rivit. Muut rivinvaihdot säilyvät (kuten 006 O3). | Päätetty |
| O3 | Muistiinpanoissa näkyvät kirjoittajan nimi, luontiaika ja muokkausaika, jos muistiinpanoa on muokattu. Poistetun käyttäjän muistiinpano näkyy hänen nimellään (kuten B6). | Päätetty |
| O4 | Muistiinpanot näkyvät kolmessa paikassa: Muistiinpanot-sivulla kaikki, kalenterissa vuoroihin ja päiviin liitetyt (005) ja autolistalla autoon liitetyt auton kohdalla. | Päätetty |
| O5 | Päivä tarkoittaa kalenteripäivää Suomen aikaa (Europe/Helsinki). Päivä saa olla menneisyydessä tai tulevaisuudessa. | Päätetty |
| O6 | Muistiinpanoon voi liittää myös menneen vuoron. Vuoroa ei voi valita kalenterihaun enimmäisvälin (62 pv, V7) ulkopuolelta valintalistalla, mutta liitos säilyy, vaikka vuoro jää kauas menneisyyteen. | Päätetty |
| O7 | Poisto on lopullinen. | Päätetty |
| O8 | Muistiinpanot säilyvät, kunnes kirjoittaja tai SuperAdmin poistaa ne. Automaattista poistoa ei ole. | Vahvistettu (vastaus A76) |
| O9 | Muistiinpanot-sivulla on 20 muistiinpanoa sivua kohti, uusin ensin. Listaa voi rajata autolla ja aikavälillä, joka koskee luontiaikaa tai liitettyä päivää. | Vahvistettu (vastaus A77) |
| O10 | Auto-, vuoro- ja päiväliitokset ovat toisistaan riippumattomia: muistiinpanon voi liittää vuoroon ja eri autoon kuin vuoron auto. | Vahvistettu (vastaus A78) |

## Käyttäjätarinat

- Kuljettajana haluan kertoa seuraavalle kuljettajalle auton viasta, jotta hän osaa varautua.
- SuperAdminina haluan liittää ohjeen tiettyyn vuoroon, jotta kuljettaja näkee sen kalenterissa.
- Kuljettajana haluan merkitä päivälle tiedon, joka koskee kaikkia sinä päivänä ajavia.
- SuperAdminina haluan poistaa asiattoman tai vanhentuneen muistiinpanon.

## Hyväksymiskriteerit

Esimerkeissä nykyhetki on ma 4.1.2027 kello 12:00, ellei toisin sanota.

### Onnistuneet tilanteet

**A1. Muistiinpano ilman liitosta**
- Given käyttäjä on Admin
- When hän kirjoittaa muistiinpanon "Kahvinkeitin rikki" liittämättä sitä mihinkään
- Then muistiinpano näkyy Muistiinpanot-sivulla, ja kirjoittajaksi ja luontiajaksi on asetettu hän ja nykyhetki (M1, M2, M4, M6)

**A2. Autoon liitetty muistiinpano**
- Given Mercedes on olemassa
- When käyttäjä liittää muistiinpanon "Vasen takarengas pehmeä" Mercedekseen
- Then muistiinpano näkyy Muistiinpanot-sivulla ja autolistalla Mercedeksen kohdalla (M2, M3, O4)

**A3. Vuoroon liitetty muistiinpano**
- Given tiistaina on vuoro 8–16
- When SuperAdmin liittää vuoroon muistiinpanon "Hae avaimet toimistolta"
- Then muistiinpano näkyy kalenterissa tiistain vuorossa ja Muistiinpanot-sivulla (M2, M3, O4)

**A4. Päivään liitetty muistiinpano**
- Given käyttäjä on kirjautunut
- When hän liittää muistiinpanon "Mikkelin torilla tapahtuma, Hallituskatu suljettu" keskiviikolle 6.1.2027
- Then muistiinpano näkyy kalenterissa keskiviikon kohdalla (M2, O4, O5)

**A5. Usea liitos**
- Given tiistaina on Caddyn vuoro
- When käyttäjä liittää muistiinpanon Caddyyn, tiistain vuoroon ja tiistaihin
- Then muistiinpano näkyy autolistalla Caddyn kohdalla, kalenterissa vuorossa ja päivällä, ja Muistiinpanot-sivulla kerran (M2, O4)

**A6. Kaikki näkevät kaikki**
- Given Admin A on kirjoittanut muistiinpanon
- When Admin B tai SuperAdmin avaa Muistiinpanot-sivun
- Then he näkevät muistiinpanon, A:n nimen ja luontiajan (M4, O3)

**A7. Oman muistiinpanon muokkaus**
- Given käyttäjä on kirjoittanut muistiinpanon
- When hän muuttaa sen sisältöä ja liitoksia
- Then muutokset tallentuvat, Muokattu-aika päivittyy, ja kirjoittaja ja luontiaika pysyvät (M5, M6)

**A8. Oman muistiinpanon poisto**
- Given käyttäjä on kirjoittanut muistiinpanon
- When hän poistaa sen
- Then muistiinpano poistuu kaikkialta (M5, O7)

**A9. SuperAdmin poistaa toisen muistiinpanon**
- Given Admin on kirjoittanut muistiinpanon
- When SuperAdmin poistaa sen
- Then muistiinpano poistuu kaikkialta (M5)

**A10. Vuoron poisto**
- Given tulevaan vuoroon on liitetty muistiinpano
- When SuperAdmin poistaa vuoron
- Then muistiinpano säilyy Muistiinpanot-sivulla ilman vuoroa, ja sen muut liitokset säilyvät (M7, 005 A10)

**A11. Auton poisto**
- Given muistiinpano on liitetty autoon
- When SuperAdmin poistaa auton
- Then muistiinpano näkyy Muistiinpanot-sivulla edelleen poistetun auton nimellä (M7, C5)

**A12. Poistetun käyttäjän muistiinpano**
- Given Admin on kirjoittanut muistiinpanon, ja SuperAdmin poistaa Adminin
- When joku avaa Muistiinpanot-sivun
- Then muistiinpano näkyy poistetun käyttäjän nimellä (O3, vastaus A6)

**A13. Raja-arvot**
- Given käyttäjä kirjoittaa muistiinpanon
- When sisältö on 1 tai 2500 merkkiä
- Then muistiinpano luodaan (M1)

**A14. HTML näkyy tekstinä ja rivinvaihdot säilyvät**
- Given käyttäjä kirjoittaa sisältöön `<b>Tärkeä</b>` ja kaksi riviä
- When muistiinpano näytetään
- Then teksti näkyy sellaisenaan kahdella rivillä (M1, O2)

**A15. Selaus ja rajaus**
- Given muistiinpanoja on 25, joista 3 on liitetty Mercedekseen
- When käyttäjä avaa Muistiinpanot-sivun ja rajaa sen sitten Mercedekseen
- Then ensimmäisellä sivulla on 20 uusinta uusin ensin, ja rajattuna näkyvät vain Mercedeksen 3 muistiinpanoa (M4, O9)

**A16. Vuoro ja eri auto**
- Given tiistain vuoro ajetaan Mercedeksellä
- When käyttäjä liittää muistiinpanon "Vaihdettu Caddyyn klo 12" tiistain vuoroon ja Caddyyn
- Then muistiinpano tallentuu kummallakin liitoksella (M2, O10)

### Hylkäykset

Hylkäys ei muuta mitään tietoja.

| # | Given | When | Then | Sääntö |
|---|---|---|---|---|
| H1 | Käyttäjä ei ole kirjautunut | yrittää lukea, kirjoittaa, muokata tai poistaa muistiinpanoja | hylätään: kirjautuminen vaaditaan | M4 |
| H2 | – | sisältö puuttuu, on pelkkiä välilyöntejä tai on 2501 merkkiä | hylätään: sisältö on virheellinen | M1 |
| H3 | Vuoroa ei ole tai se on poistettu | muistiinpano liitetään siihen | hylätään: vuoroa ei löydy | M3 |
| H4 | Auto on poistettu | muistiinpano liitetään siihen | hylätään: autoa ei löydy | M3 |
| H5 | Admin A on kirjoittanut muistiinpanon | Admin B yrittää muokata tai poistaa sen | hylätään: ei oikeutta | M5 |
| H6 | Admin on kirjoittanut muistiinpanon | SuperAdmin yrittää muokata sen | hylätään: ei oikeutta (SuperAdmin voi vain poistaa) | M5 |
| H7 | Pyyntö tehdään ohi frontin | pyynnössä on mukana toinen kirjoittaja tai luontiaika | annetut arvot ohitetaan | M6 |
| H8 | Muistiinpanoa ei ole | sitä muokataan tai se poistetaan | hylätään: muistiinpanoa ei löydy | M5 |
| H9 | – | kävijä hakee muistiinpanoja julkisen sivuston kautta tai ohi frontin kirjautumatta | muistiinpanoja ei palauteta | M4 |

## Ei-tavoitteet

Tämä speksi ei kata seuraavia:

- Ilmoitukset uusista muistiinpanoista (sähköposti tai puhelin).
- Kuvat ja liitetiedostot muistiinpanoissa.
- Kommentointi, kuittaus ("luettu") tai tehtävälista.
- Kalenterin ulkoasu ja se, miten muistiinpano näkyy vuoron kohdalla ([005](005-vuorokalenteri.md), ui.md).
- Auton huoltohistoria (004:n ei-tavoite): huomiot kirjoitetaan muistiinpanoihin, mutta niistä ei tehdä raportteja.
- Reitit ja statuskoodit (rajapinta.md).

## Kysymykset ja vastaukset

Kirjoita vastaus Vastaus-sarakkeeseen; tyhjä = edetään oletuksella.

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A76 | Säilyvätkö muistiinpanot, kunnes joku poistaa ne, vai poistetaanko vanhat automaattisesti? | Säilyvät, kunnes kirjoittaja tai SuperAdmin poistaa ne. | Oletus |
| A77 | Miten Muistiinpanot-sivua selataan? | Uusin ensin, 20 sivulla. Listaa voi rajata autolla ja aikavälillä (luontiaika tai liitetty päivä). | Oletus |
| A78 | Saako muistiinpanon liittää vuoroon ja eri autoon kuin vuoron auto? | Saa. Liitokset ovat toisistaan riippumattomia (M2), koska muistiinpano voi koskea esim. auton vaihtoa vuoron aikana. | Oletus |

## Jäljitettävyys

| Sääntö | Kriteerit |
|---|---|
| M1 | A1, A13, A14, H2 |
| M2 | A1, A2, A3, A4, A5, A16 |
| M3 | A2, A3, H3, H4 |
| M4 | A1, A6, A15, H1, H9 |
| M5 | A7, A8, A9, H5, H6, H8 |
| M6 | A1, A7, H7 |
| M7 | A10, A11 |
