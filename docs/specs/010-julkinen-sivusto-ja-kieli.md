# 010 – Julkinen sivusto ja kieli

Lähteet: [Havainnot.md](../Havainnot.md) (A8, A9), [Domain.md](../Domain.md) (A19, A21), [Nykyinen-sivusto.md](../Nykyinen-sivusto.md) (A57–A61, A64, A65). Kootut speksit: blogi [006](006-blogi.md), palvelut [007](007-palvelut.md), ilmoitukset [008](008-ilmoitukset.md), kyytitilaus [009](009-kyytitilaus.md), kalusto [004](004-autot.md) (A10).

Tilaus: "verkkosivusto, jossa kerrotaan yrityksen tarjoamista palveluista." Asiakkaan vastaus A9: "Sivuston kieli on Suomi, mutta voidaan vaihtaa englanniksi."

Merkinnät: pelkkä A1, A2… on hyväksymiskriteeri. Asiakkaan vastaukseen viitataan muodossa "vastaus A1".

## Tavoite

Kävijä tutustuu yritykseen kirjautumatta: näkee ajankohtaiset ilmoitukset, palvelut, kuljettajan, kaluston ja usein kysytyt kysymykset, lukee blogia ja tilaa kyydin puhelimella tai lomakkeella. Sivuston voi lukea suomeksi tai englanniksi, ja hakukone löytää jokaisen sivun kummallakin kielellä.

Tämä speksi kokoaa julkisen puolen: mitä sivuilla on ja miten ne liittyvät toisiinsa. Yksittäisten osien säännöt ovat niiden omissa spekseissä, eikä niitä toisteta tässä.

**Kiinteä teksti** on käyttöliittymän teksti, joka on käännöstiedostossa eikä tietokannassa (esim. navigaatio, kuljettajan esittely ja Usein kysyttyä). **Hallittava teksti** on SuperAdminin tietokantaan kirjoittamaa (palvelut ja ilmoitukset).

## Oletukset

| # | Oletus | Tila |
|---|---|---|
| O1 | Navigaatiossa ovat järjestyksessä: Etusivu, Palvelut (valikko, P6), Kalusto, Blogi, Tilaa kyyti, Yhteystiedot, kielen vaihto (FI / EN) ja soittopainike. | Päätetty |
| O2 | Soittopainike (040 511 8663) näkyy navigaatiossa aina, myös puhelimella valikon ollessa kiinni. | Vahvistettu (vastaus A61) |
| O3 | Etusivun osiot järjestyksessä: ilmoitukset (vain jos voimassa on yksikin, 008 A9), esittely ja soittopainike, palvelut, kuljettajan esittely, kalusto, Usein kysyttyä ja yhteystiedot. | Päätetty |
| O4 | Kieli on osoitteessa: suomi ilman etuliitettä (`/palvelut/kela-kyydit`) ja englanti etuliitteellä `/en` (`/en/palvelut/kela-kyydit`). Palvelun osoitetunnus on molemmilla kielillä sama (P7). | Päätetty |
| O5 | Kielen vaihto vie saman sivun toiselle kielelle. Ensimmäisellä käynnillä kieli on suomi; selaimen kieliasetusta ei käytetä, koska hakukoneen pitää saada sama sivu kuin kävijän. | Päätetty |
| O6 | Hallittava teksti näytetään sivuston kielellä, ja puuttuva englanninkielinen teksti korvataan suomenkielisellä (`LocalizedText`). Blogipostaus näytetään aina kirjoituskielellään (006 O6). | Vahvistettu (vastaukset A19 ja A21) |
| O7 | Yhteystiedoissa ovat yritys, puhelin, sähköposti, Kelan tilausnumero 0800 415 700 ja linkki tietosuojaselosteeseen. | Vahvistettu (vastaukset A57 ja A61) |
| O8 | Evästeruutu näkyy ensimmäisellä käynnillä, ja siinä on valinnat Hyväksy tilastot ja Vain välttämättömät. Kävijätilastoja ei ladata ennen hyväksyntää. Valinta muistetaan 12 kuukautta, ja sen voi muuttaa alatunnisteen linkistä Evästeasetukset. | Vahvistettu (vastaukset A60 ja A65), säilytysaika päätetty |
| O9 | Jokaisella sivulla on sivun kieli merkittynä, oma selaimen otsikko ja hakutuloksen kuvaus, sekä linkit saman sivun toiseen kieliversioon hakukoneita varten. | Päätetty (P8 laajennettuna kaikkiin sivuihin) |
| O10 | Puhelimella navigaatio avautuu valikkopainikkeesta ja sulkeutuu, kun kävijä valitsee linkin. | Päätetty |
| O11 | Kirjautuneelle käyttäjälle julkinen sivusto näyttää samalta, mutta navigaatiossa on lisäksi linkki Hallinta. | Päätetty |
| O12 | Kalusto on etusivun osio, ei oma sivu. Navigaation Kalusto-linkki vie siihen. | Vahvistettu (vastaus A72) |
| O13 | Kuljettajan esittely, Usein kysyttyä ja yhteystiedot ovat kiinteitä tekstejä. SuperAdmin ei muuta niitä sovelluksessa, vaan muutos tehdään ohjelmoijan kautta. | Vahvistettu (vastaus A73) |
| O14 | Ohjelmoija kääntää kiinteät tekstit englanniksi, ja asiakas tarkistaa käännökset ennen julkaisua. | Vahvistettu (vastaus A74) |
| O15 | Henkilökunnan kirjautumislinkki "Henkilökunta" on alatunnisteessa, ei navigaatiossa. | Vahvistettu (vastaus A75) |

## Käyttäjätarinat

- Kävijänä haluan nähdä heti etusivulla, miten saan kyydin, jotta voin soittaa tai tilata nopeasti.
- Englanninkielisenä kävijänä haluan lukea sivuston englanniksi.
- Kävijänä haluan tietää, kuka minua kuljettaa ja millä autolla.
- Kävijänä haluan päättää, kerätäänkö käynnistäni tilastoja.
- Yrittäjänä haluan, että hakukone löytää sivut suomeksi ja englanniksi.

## Hyväksymiskriteerit

Esimerkeissä näkyvissä ovat palvelut Perus taksipalvelu ja Kela-kyydit, voimassa on yksi ilmoitus, ja kävijä ei ole kirjautunut, ellei toisin sanota.

### Onnistuneet tilanteet

**A1. Navigaatio**
- Given kävijä avaa minkä tahansa julkisen sivun
- When hän katsoo navigaatiota
- Then hän näkee Etusivun, Palvelut-valikon, jossa ovat Perus taksipalvelu ja Kela-kyydit tässä järjestyksessä, Kaluston, Blogin, Tilaa kyyti, Yhteystiedot, kielen vaihdon ja soittopainikkeen (P3, P6, O1)

**A2. Soittopainike**
- Given kävijä on puhelimella, ja valikko on kiinni
- When hän painaa soittopainiketta
- Then puhelin aloittaa puhelun numeroon +358 40 511 8663 (O2, vastaus A61)

**A3. Etusivu**
- Given kävijä avaa etusivun
- When sivu latautuu
- Then hän näkee järjestyksessä ilmoituksen, esittelyn soittopainikkeineen, palvelut, kuljettajan esittelyn, kaluston kortit, Usein kysyttyä ja yhteystiedot (I4, C7, O3, vastaukset A58 ja A59)

**A4. Etusivu ilman ilmoituksia**
- Given yhtään ilmoitusta ei ole voimassa
- When kävijä avaa etusivun
- Then sivu alkaa esittelystä, eikä tyhjää ilmoitusosiota näy (I4, O3)

**A5. Kielen vaihto palvelun sivulla**
- Given kävijä on sivulla `/palvelut/kela-kyydit`, ja palvelulla on englanninkieliset tekstit
- When hän valitsee EN
- Then hän on sivulla `/en/palvelut/kela-kyydit`, ja palvelun tekstit, navigaatio ja muut kiinteät tekstit ovat englanniksi (P1, P7, O4, O5)

**A6. Englanninkielinen teksti puuttuu**
- Given ilmoituksella ei ole englanninkielisiä tekstejä
- When kävijä avaa etusivun englanniksi
- Then ilmoitus näkyy suomeksi ja muu sivu englanniksi (`LocalizedText`, O6)

**A7. Blogi englanniksi**
- Given blogissa on suomeksi kirjoitettu postaus
- When kävijä avaa blogin englanniksi
- Then blogin kiinteät tekstit ovat englanniksi ja postaus suomeksi (B6, O6)

**A8. Suora osoite englanniksi**
- Given kävijä ei ole käynyt sivustolla
- When hän avaa osoitteen `/en/blogi` hakutuloksesta
- Then sivu on englanniksi, ja kielen vaihto vie osoitteeseen `/blogi` (O4, O5)

**A9. Hakukoneen tiedot**
- Given kävijä tai hakukone avaa minkä tahansa julkisen sivun suomeksi
- When se lukee sivun
- Then sivussa on kieli suomi, oma selaimen otsikko ja hakutuloksen kuvaus sekä linkki saman sivun englanninkieliseen versioon (P8, O9)

**A10. Evästeruutu ensimmäisellä käynnillä**
- Given kävijä ei ole käynyt sivustolla
- When hän avaa minkä tahansa sivun
- Then hän näkee evästeruudun, eikä kävijätilastoja ladata (O8, vastaukset A60 ja A65)

**A11. Tilastot hyväksytään**
- Given evästeruutu on auki
- When kävijä valitsee Hyväksy tilastot
- Then kävijätilastot otetaan käyttöön, eikä ruutua näytetä hänelle uudelleen 12 kuukauteen (O8)

**A12. Vain välttämättömät**
- Given evästeruutu on auki
- When kävijä valitsee Vain välttämättömät
- Then kävijätilastoja ei ladata, ja kieli ja kirjautuminen toimivat normaalisti (O8, vastaus A65)

**A13. Valinnan muuttaminen**
- Given kävijä on hyväksynyt tilastot
- When hän avaa alatunnisteesta Evästeasetukset ja valitsee Vain välttämättömät
- Then kävijätilastoja ei enää ladata (O8)

**A14. Tilaa kyyti**
- Given kävijä on millä tahansa julkisella sivulla
- When hän valitsee navigaatiosta Tilaa kyyti
- Then hän on kyytitilauslomakkeella samalla kielellä ([009](009-kyytitilaus.md), O1)

**A15. Yhteystiedot**
- Given kävijä valitsee navigaatiosta Yhteystiedot
- When etusivun yhteystieto-osio näkyy
- Then siinä ovat VO-LA Verner Oy, puhelin 040 511 8663, sähköposti mikko@taksimikkeli.com, Kelan tilausnumero 0800 415 700 ja linkki tietosuojaselosteeseen (R9, O7)

**A16. Puhelimen valikko**
- Given kävijä on puhelimella
- When hän avaa valikon ja valitsee Palvelut-valikosta Kela-kyydit
- Then hän on palvelun sivulla, ja valikko on kiinni (P6, O10)

**A17. Kirjautunut käyttäjä**
- Given käyttäjä on kirjautunut
- When hän avaa etusivun
- Then sivu on sama kuin kävijälle, ja navigaatiossa on lisäksi Hallinta (O11)

**A18. Henkilökunnan kirjautuminen**
- Given kävijä ei ole kirjautunut
- When hän valitsee alatunnisteesta Henkilökunta
- Then hän on kirjautumissivulla ([001](001-kirjautuminen.md)). Navigaatiossa ei ole kirjautumislinkkiä (O1, O15)

**A19. Kalusto-linkki**
- Given kävijä on blogissa
- When hän valitsee navigaatiosta Kalusto
- Then hän on etusivun kalusto-osiossa (C7, O12)

### Hylkäykset

| # | Given | When | Then | Sääntö |
|---|---|---|---|---|
| H1 | – | kävijä avaa osoitteen, jota ei ole (esim. `/hinnasto`) | sivua ei löydy -sivu osoitteen kielellä ja linkki etusivulle; hakukone saa tiedon, ettei sivua ole | O4 |
| H2 | Palvelu on piilotettu | kävijä avaa sen osoitteen suoraan | sivua ei löydy -sivu, eikä palvelun tekstejä palauteta | P3, 007 H10 |
| H3 | Blogipostaus on poistettu | kävijä avaa sen osoitteen | sivua ei löydy -sivu | B4, B6 |
| H4 | – | kävijä avaa osoitteen muulla kielellä, esim. `/de/blogi` | sivua ei löydy -sivu suomeksi | O4 |
| H5 | Kävijä ei ole kirjautunut | avaa hallintasivun osoitteen | ohjataan kirjautumiseen ([001](001-kirjautuminen.md)), eikä hallintasivun tietoja palauteta | O11 |

## Ei-tavoitteet

Tämä speksi ei kata seuraavia:

- Yksittäisten osien säännöt: blogi ([006](006-blogi.md)), palvelut ([007](007-palvelut.md)), ilmoitukset ([008](008-ilmoitukset.md)), kyytitilaus ([009](009-kyytitilaus.md)) ja kaluston kortin sisältö ([004](004-autot.md) A10).
- Ulkoasu, värit, kuvat ja kiinteiden tekstien sanamuoto (ui.md). Sisällön pohjana on [Nykyinen-sivusto.md](../Nykyinen-sivusto.md).
- Miten sivut tehdään hakukoneille luettaviksi (palvelimella valmiiksi tehty HTML vai selaimessa piirtyvä): arkkitehtuuri.md ja [ADR 0001](../adr/0001-palvelinpiirto.md).
- Kävijätilastotyökalun valinta (arkkitehtuuri.md).
- Tietosuojaselosteen teksti: asiakas kirjoittaa sen.
- Muut kielet kuin suomi ja englanti, sekä hinnasto (vastaus A8).

## Kysymykset ja vastaukset

Kirjoita vastaus Vastaus-sarakkeeseen; tyhjä = edetään oletuksella.

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A72 | Onko kalusto etusivun osio vai oma sivu? | Etusivun osio, johon navigaation Kalusto-linkki vie. Kaksi autoa mahtuu hyvin etusivulle. | Oletus |
| A73 | Pitääkö SuperAdminin voida muuttaa kuljettajan esittelyä, Usein kysyttyä -kysymyksiä ja yhteystietoja sovelluksessa? | Ei. Ne ovat kiinteitä tekstejä, ja muutos tehdään ohjelmoijan kautta. Ne muuttuvat harvoin, ja hallinta lisäisi työtä. | Oletus |
| A74 | Kuka kirjoittaa kiinteiden tekstien (navigaatio, esittely, Usein kysyttyä) englanninkieliset versiot? | Ohjelmoija kääntää ne, ja asiakas tarkistaa ennen julkaisua. | Oletus |
| A75 | Missä on henkilökunnan kirjautumislinkki? | Alatunnisteessa pienenä linkkinä "Henkilökunta". Navigaatiossa sitä ei ole, koska kävijät eivät tarvitse sitä. | Oletus |

## Jäljitettävyys

| Sääntö | Kriteerit |
|---|---|
| `LocalizedText` | A6 |
| B4, B6 | A7, H3 |
| C7 | A3, A19 |
| I4 | A3, A4 |
| P1, P7 | A5 |
| P3, P6 | A1, A16, H2 |
| P8 | A9 |
| R9 | A15 |
| O1–O15 (ei omia domain-sääntöjä) | A1–A19, H1, H4, H5 |
