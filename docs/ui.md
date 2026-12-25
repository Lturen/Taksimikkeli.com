# Käyttöliittymä — Taksimikkeli

Tämä dokumentti kokoaa vaatimukset, jotka kuuluvat käyttöliittymään (React) eivätkä [Domain.md](Domain.md):iin tai spekseihin: sivut ja osoitteet, navigaatio, kielet, ulkoasu, tilat ja sähköpostien sisältö. Käyttöliittymä puhuu vain API:n kanssa ([rajapinta.md](rajapinta.md)) eikä sisällä liiketoimintasääntöjä. Sääntö, jonka UI tarkistaa (esim. pakollinen kenttä), tarkistetaan aina myös palvelimella. Rakenne, paketit ja frontendin kiellot ovat [arkkitehtuuri.md](arkkitehtuuri.md):n osiossa Frontend.

Lähteet: [Tilaus.md](Tilaus.md), [Havainnot.md](Havainnot.md), [Nykyinen-sivusto.md](Nykyinen-sivusto.md), speksit [001](specs/001-kirjautuminen.md)–[011](specs/011-muistiinpanot.md), erityisesti [010](specs/010-julkinen-sivusto-ja-kieli.md). Malli: [../../Pelihuone/docs/ui.md](../../Pelihuone/docs/ui.md).

**Tila: valmis.** Kysymysten A97–A103 ja A116 vastaukset ovat tiedoston lopussa.

## Sivut ja osoitteet

### Julkinen sivusto

Palvelimella piirretyt sivut ([arkkitehtuuri.md](arkkitehtuuri.md), A79). Suomi ilman etuliitettä, englanti etuliitteellä `/en` (010 O4). Osoitteiden sanat ovat suomeksi myös englanninkielisellä polulla, jotta osoitetunnus on molemmilla kielillä sama (P7, B12).

| Sivu | Osoite (fi / en) | Sisältö | Speksi |
|---|---|---|---|
| Etusivu | `/` · `/en` | Osiot järjestyksessä (010 O3): ilmoitukset (vain jos voimassa), esittely ja soittopainike, palvelut kortteina, kuljettajan esittely, kalusto (`#kalusto`), Usein kysyttyä, yhteystiedot (`#yhteystiedot`) | 010, 008, 007, 004 |
| Palvelu | `/palvelut/<osoitetunnus>` · `/en/palvelut/<osoitetunnus>` | H1 = palvelun otsikko, kuva, kuvaus, soittopainike ja linkki lomakkeelle | 007 |
| Blogi | `/blogi` · `/en/blogi` | Postaukset uusin ensin, sivutus (`?sivu=2`) | 006 |
| Blogipostaus | `/blogi/<osoitetunnus>` · `/en/blogi/<osoitetunnus>` | Otsikko, kirjoittaja tai yrityksen nimi (B10), julkaisu- ja muokkausaika, kuva ja teksti kirjoituskielellään (B13) | 006 |
| Tilaa kyyti | `/tilaa-kyyti` · `/en/tilaa-kyyti` | Lomake ja sen ohjetekstit (009 O3–O7) | 009 |
| Tietosuojaseloste | `/tietosuoja` · `/en/tietosuoja` | Asiakkaan kirjoittama teksti käännöstiedostossa. Mainitsee Google Analyticsin (A80). | 010 O7 |
| Sivua ei löydy | mikä tahansa muu | Viesti osoitteen kielellä ja linkki etusivulle, status 404 | 010 H1–H4 |

Lisäksi resurssireitit `sitemap.xml` ja `robots.txt` ([arkkitehtuuri.md](arkkitehtuuri.md), Hakukonenäkyvyys).

### Hallinta

Selaimessa piirretyt sivut, `noindex`. Kirjautumaton ohjataan kirjautumiseen, ja kirjautumisen jälkeen hän palaa sivulle, jota yritti avata (009 O10). Osoitteessa ei ole kieltä (A100).

| Sivu | Osoite | Kuka | Sisältö | Speksi |
|---|---|---|---|---|
| Kirjautuminen | `/kirjaudu` | Kirjautumaton | Sähköposti ja salasana | 001 |
| Kalenteri | `/hallinta` | Kaikki kirjautuneet | Vuorot ja niiden muistiinpanot. SuperAdmin lisää, muokkaa ja poistaa vuoroja (A101, A102). | 005, 011 |
| Muistiinpanot | `/hallinta/muistiinpanot` | Kaikki kirjautuneet | Lista (20/sivu), rajaus autolla ja aikavälillä, uusi muistiinpano | 011 |
| Autot | `/hallinta/autot` | Kaikki kirjautuneet; muutokset SuperAdmin | Autolista tiloineen ja kuvineen sekä autoon liitetyt muistiinpanot | 004, 011 |
| Blogi | `/hallinta/blogi` | Kaikki kirjautuneet | Kaikki postaukset, omien muokkaus, uusi postaus | 006 |
| Kyytitilaukset | `/hallinta/kyytitilaukset` | SuperAdmin | Uudet ensin noutoajan mukaan, sitten käsitellyt (009 O8) | 009 |
| Kyytitilaus | `/hallinta/kyytitilaukset/<id>` | SuperAdmin | Tilauksen tiedot, hyväksyntä tai hylkäys ja viesti. Sähköpostin "Avaa tilaus" -linkki tulee tänne. | 009 |
| Palvelut | `/hallinta/palvelut` | SuperAdmin | Lista järjestyksessä, siirto ylös ja alas, piilotus, lisäys ja muokkaus | 007 |
| Ilmoitukset | `/hallinta/ilmoitukset` | SuperAdmin | Lista tiloineen (voimassa, tuleva, päättynyt; tila tulee API:sta), lisäys ja muokkaus | 008 |
| Käyttäjät | `/hallinta/kayttajat` | SuperAdmin | Työntekijät aakkosjärjestyksessä, lisäys, muokkaus, salasanan asetus ja poisto | 003 |
| Oma tili | `/hallinta/oma-tili` | Kaikki kirjautuneet | Oman salasanan vaihto; SuperAdminilla myös sähköpostin vaihto | 003 |

Hallinnan ylävalikossa näkyvät vain sivut, joihin käyttäjällä on oikeus, sekä linkit Sivustolle ja Kirjaudu ulos. Piilottaminen on mukavuutta, ei suojaus: palvelin hylkää luvattoman pyynnön aina.

## Navigaatio

**Julkinen sivusto** (010 O1, O2, O10, O11, O15):

- Ylhäällä vasemmalla VO-LA Vernerin logo (linkki etusivulle, A98). Sen jälkeen Etusivu, Palvelut (valikko näkyvistä palveluista järjestyksessä, P6), Kalusto (`/#kalusto`), Blogi, Tilaa kyyti, Yhteystiedot (`/#yhteystiedot`), kielen vaihto FI / EN ja soittopainike.
- Soittopainike on aina näkyvissä, myös puhelimella valikon ollessa kiinni. Se on `tel:+358405118663`-linkki, jossa näkyy numero 040 511 8663.
- Puhelimella linkit ovat valikkopainikkeen takana. Valikko sulkeutuu, kun linkki valitaan.
- Kirjautuneella navigaatiossa on lisäksi Hallinta.
- Alatunnisteessa: yrityksen nimi ja yhteystiedot, Tietosuojaseloste, Evästeasetukset ja pieni linkki Henkilökunta (`/kirjaudu`).

**Kielen vaihto** vie saman sivun toiselle kielelle (010 O5). Blogipostauksen sisältö ei vaihdu, vain sivun kiinteät tekstit (B13).

## Kielet

- Kaikki kiinteät tekstit (navigaatio, esittely, Usein kysyttyä, ohjeet, virheet, hallinta) ovat käännöstiedostoissa `fi.json` ja `en.json`. Ohjelmoija kääntää, asiakas tarkistaa (A74).
- Kiinteiden tekstien pohja on [Nykyinen-sivusto.md](Nykyinen-sivusto.md): esittely, kuljettajan esittely ja Usein kysyttyä -osion seitsemän kysymystä kirjoitetaan uudelleen sen aiheista. Hintoja ei mainita (A8).
- SuperAdminin teksti (palvelut, ilmoitukset) näytetään sivun kielellä, ja puuttuva englanninkielinen korvataan suomenkielisellä (010 O6).
- Virheet tulevat API:sta koodina, ja käyttöliittymä näyttää käännöksen `errors.<CODE>` ([rajapinta.md](rajapinta.md)). Jos käännös puuttuu, näytetään yleinen virhe, ei palvelimen viestiä. Kenttävirheissä käytetään vastauksen `details`-kenttiä (esim. "Enintään 500 merkkiä").
- Ajat näytetään Suomen aikana (Europe/Helsinki) sivun kielen muodossa:

| Kieli | Päivä ja aika | Pelkkä päivä |
|---|---|---|
| suomi | ti 23.12.2026 klo 14.30 | 23.12.2026 |
| englanti | Tue 23 Dec 2026, 14:30 | 23 Dec 2026 |

## Ulkoasu ja brändi

Ulkoasun pohja on asiakkaan nykyinen sivusto https://taksimikkeli.com/ (vastaus A97): sen värit, fontit ja tunnelma. Sivuston koodia ei oteta, vaan ulkoasu tehdään uudelleen tämän dokumentin mukaan. Tämä muuttaa [Nykyinen-sivusto.md](Nykyinen-sivusto.md):n linjausta, jonka mukaan ulkoasua ei oteta. Värit on luettu nykyisen sivuston tyylitiedostosta 2026-12-23.

| Käyttö | Väri | Nykyisellä sivulla |
|---|---|---|
| Tumma pohja: ylänavigaatio, alatunniste, tummat osiot, otsikot vaalealla pohjalla | `#071923` (tumma yönsininen) | taustaväri ja otsikkoväri |
| Pääväri: painikkeet, soittopainike, korostukset | `#0196CE` (sininen) | brändiväri ja linkit |
| Tumma sininen: linkit ja pieni teksti valkoisella pohjalla, painikkeen hover | `#0B4F71` | paletin väri |
| Vaalea sininen: vaaleat osiot ja kortit | `#EAF8FC` | paletin väri |
| Leipäteksti | `#1A1A1A` valkoisella pohjalla | leipätekstin väri |
| Toissijainen teksti (ajat, kuvatekstit) | `#5F6B73` | paletin väri |
| Onnistuminen, varoitus, virhe | vihreä, oranssi ja punainen sävyt, joiden kontrasti riittää | – |

- **Ei keltaista** (vastaus A97). Taksikyltti näkyy vain valokuvissa.
- **Kontrasti:** valkoinen teksti siniselle `#0196CE` ja sininen teksti valkoiselle jäävät alle WCAG AA:n vaatiman 4,5:1, joten niitä käytetään vain isossa ja lihavoidussa tekstissä (painikkeet, otsikot), jossa raja on 3:1. Linkit ja pieni teksti ovat tummalla sinisellä `#0B4F71`. Tarkka tarkistus tehdään toteutuksessa kontrastimittarilla.
- **Fontit:** otsikot Montserrat, leipäteksti Alata, kuten nykyisellä sivulla. Fonttitiedostot (WOFF2) ovat sivuston omia tiedostoja kansiossa `web/public/fonts/` eivätkä lataudu Googlen palvelimelta, koska ulkoinen fonttipyyntö lähettäisi kävijän IP-osoitteen Googlelle ennen suostumusta (010 O8). Molemmat fontit ovat avoimella lisenssillä (SIL OFL).
- Värit, fontit ja välit ovat CSS-muuttujina tiedostossa `theme/theme.css` ([arkkitehtuuri.md](arkkitehtuuri.md)).
- **Logo (vastaus A98):** ylänavigaatiossa on VO-LA Vernerin logo (`Kuvia/Vola_Verner.png`, 444 × 157 px). Logossa on oma tumma tausta (`#101F28`), joten ylänavigaation tausta on sama `#101F28`, jottei logon reuna erotu. Logo on linkki etusivulle, ja sen `alt`-teksti on "VO-LA Verner Oy – Taksi Mikkeli".
- **Favicon (A103):** VOLA-logon tiesymboli neliöksi rajattuna (`favicon.ico`, `icon.svg` ja `apple-touch-icon.png` 180 × 180). Nykyisen sivuston favicon on Mercedeksen tähti, jota ei käytetä: se on Mercedes-Benzin tavaramerkki, eikä yrityksellä ole oikeutta käyttää sitä omana tunnuksenaan.
- Tummaa teemaa ei tehdä.
- **Uudistettu ilme (A121):** puhelinnumero on sivuston näkyvin elementti: ylänavigaatiossa, esittelyssä ja suurena yhteystiedoissa. Osioiden välit ovat väljät, ja kulmat ovat pyöristetyt. Kortit ovat valkoisia, ja kuva ulottuu kortin reunoihin. Palvelun kortti on kokonaan linkki. Yhteystiedot ovat tummalla pohjalla ja jatkuvat alatunnisteeseen.
- Liikettä on vain pienissä siirtymissä, ja se poistuu, jos kävijä on valinnut laitteeltaan vähennetyn liikkeen.

### Kuvat (vastaus A99)

Asiakkaan kuvat ovat kansiossa [Kuvia/](../Kuvia/) alkuperäisinä. Toteutuksessa ne muunnetaan WebP:ksi ja kopioidaan kansioon `web/public/sivusto/` sisällön mukaan nimettyinä (A79), esim. osoitteeseen `/sivusto/kuljettaja-mikko-muttilainen.webp`. Polku `/kuvat/` on varattu API:n tarjoilemille ladatuille kuville ([rajapinta.md](rajapinta.md)), joten kiinteät kuvat eivät ole siellä. Alkuperäisiä ei käytetä sivustolla sellaisenaan.

| Alkuperäinen | Sivustolla | Missä | `alt` (fi) |
|---|---|---|---|
| `Vola_Verner.png` | `vola-verner-logo.webp` (lisäksi favicon, A103) | Ylänavigaatio | VO-LA Verner Oy – Taksi Mikkeli |
| `Taksi Mikkeli.png` | `taksi-mikkeli-mercedes.webp` | Etusivun esittely (yrityksen esittely ja soittopainike) | Valkoinen Mercedes-Benz-taksi Mikkelin satamassa auringonlaskussa |
| `Mikko Muttilainen.png` | `kuljettaja-mikko-muttilainen.webp` | Etusivun kuljettajan esittely | Taksinkuljettaja Mikko Muttilainen avaa auton oven |
| `Taksi Mikkeli.png` rajattuna 1200 × 630 | `og-default.jpg` | Hakutuloksen ja somejaon oletuskuva | – |

- Kuvat ovat noin 650–690 px leveitä ja neliön muotoisia. Siksi esittelyssä kuva on tekstin vieressä (puhelimella tekstin yläpuolella), ei koko leveän näytön taustana, jossa se näyttäisi sumealta. Jos asiakas toimittaa myöhemmin isommat alkuperäiset, ne vaihdetaan samoille nimille.
- Somejaon oletuskuva suurennetaan 1200 px leveäksi, joten sen tarkkuus on heikompi. Isompi alkuperäinen parantaa sitä.
- Kaluston kortissa on auton kuva, jos SuperAdmin on lisännyt sen (C7, A119). Ilman kuvaa kortissa on vain teksti.

## Saavutettavuus ja käytettävyys

- Kontrasti täyttää WCAG 2.1 AA -tason. Kaikki toimii näppäimistöllä, ja kohdistus näkyy.
- Puhelin on ensisijainen: kävijä hakee taksia yleensä puhelimella, ja kuljettaja katsoo vuoroja autossa. Sivut toimivat 360 px leveydestä alkaen.
- Tilaa ei ilmaista pelkällä värillä. Esimerkiksi auton tila Huollossa, ilmoituksen tila ja kyytitilauksen tila näkyvät myös tekstinä.
- Lomakkeen virheet näytetään kentän vieressä ja kerrotaan, miten ne korjataan. Kenttien pituusrajat tulevat API:sta (`GET /api/settings`), ja tekstikentässä näkyy merkkimäärä, kun raja lähestyy.
- Jokaisella kuvalla on `alt`-teksti, leveys ja korkeus (B9, A90).
- Poisto ja kyytitilauksen päätös kysyvät vahvistuksen (R13).

## Tilat ja virhetilanteet

Jokaisella sivulla käsitellään nämä tilat ([arkkitehtuuri.md](arkkitehtuuri.md), Frontendin testit):

- **Lataus:** latausmerkki, ei tyhjää sivua. Julkiset sivut tulevat valmiina palvelimelta, joten niillä lataus näkyy vain sivulta toiselle siirryttäessä.
- **Tyhjä:** esim. "Ei postauksia", "Ei vuoroja tällä viikolla" tai "Ei uusia kyytitilauksia". Se ei ole virhe.
- **Virhe:** selkeä viesti ja mahdollisuus yrittää uudelleen. Teknisiä viestejä ei näytetä.
- **Ei oikeutta:** kirjautumaton ohjataan kirjautumiseen ja palaa sen jälkeen alkuperäiselle sivulle. Admin, joka avaa SuperAdminin sivun, näkee viestin, ettei oikeutta ole.
- **Istunto vanhentunut:** client uusii access-tokenin itse (002). Jos uusiminen epäonnistuu, käyttäjä ohjataan kirjautumiseen, ja keskeneräinen lomake säilyy, jos mahdollista.

## Sivukohtaiset vaatimukset

### Kyytitilauslomake (009)

- Ennen kenttiä: Kela- ja sote-kyydit tilataan tilauskeskuksesta, numero 0800 415 700 (O3); kyyti on sovittu vasta vahvistuksen jälkeen, tilataan vähintään 2 tuntia etukäteen, ja kiireellisen kyydin saa puhelimella (O4, numero näkyvissä).
- Kentät: nimi, puhelin, sähköposti, nouto-osoite, määränpää, noutoaika (päivä ja kellonaika), henkilömäärä, toivottu auto ("Ei toivetta" oletuksena, O5), lisätiedot ja suostumus tietojen käsittelyyn (linkki tietosuojaselosteeseen).
- Jos yksikään auto ei ole Käytössä, lomakkeen tilalla on viesti ja soittopainike (O6).
- Lähetyksen jälkeen lomakkeen tilalla on kuittaus: pyyntö on vastaanotettu, ja vahvistus tulee sähköpostiin (O7). Lähetyspainike on estetty lähetyksen ajan, jottei tilaus lähde kahdesti.
- Selain lähettää lomakkeen suoraan API:lle ([arkkitehtuuri.md](arkkitehtuuri.md), frontendin kielto 5).

### Kalenteri (005, 011)

- Näkymä (A102): tietokoneella viikko maanantaista sunnuntaihin, puhelimella yksi päivä kerrallaan. Siirtyminen edelliseen ja seuraavaan sekä Tänään-painike.
- Jokaisessa päivässä on aikajana 00:00–24:00 (A120). Vuorot ovat siinä palkkeina kellonaikojensa kohdalla, ja samanaikaiset vuorot ovat vierekkäin. Palkissa ovat ajat, kuljettaja ja auto, ja siitä pääsee vuoron tietoihin aikajanan alle. Lyhyen vuoron palkissa tiedot ovat yhdellä rivillä, ja loppu voi jäädä pois.
- Yön yli jatkuvan vuoron palkki ulottuu ensimmäisenä päivänä aikajanan loppuun ja alkaa seuraavana päivänä sen alusta. Kummassakin palkissa lukevat vuoron oikeat ajat.
- Vuorossa näkyvät kuljettaja, auto, ajat ja lisätieto. Keskiyön yli jatkuva vuoro näkyy molempina päivinä (005 O4). Kesken oleva vuoro on korostettu.
- Jos vuoron auto on Huollossa (`vehicleInService`), vuorossa on varoitus (C4).
- SuperAdminilla on painike Lisää vuoro. Muokkauslomakkeessa ovat käytössä vain ne kentät, jotka liput sallivat: `canEditEndOnly` jättää vain päättymisajan, `canDelete` näyttää poistopainikkeen (V9). Kellonaikaa ei verrata selaimen kelloon (frontendin kielto 9).
- Vuoroon ja päivään liitetyt muistiinpanot näkyvät niiden kohdalla, ja niistä pääsee kirjoittamaan uuden muistiinpanon valmiiksi liitettynä.

### Muistiinpanot (011)

- Tekstilaatikko on valmiiksi iso (noin 10 riviä), eikä se kasva kirjoitettaessa (O1).
- Liitokset auto, vuoro ja päivä ovat valinnaisia valintoja (O10). Vuorolista näyttää enintään kalenterihaun enimmäisvälin verran vuoroja (O6).
- Kirjoittajan nimi, luontiaika ja muokkausaika näkyvät (O3).

### Blogin kirjoittaminen (006)

- Kentät: otsikko, kieli (suomi oletuksena, B13), teksti, kuva ja sen kuvausteksti, sekä valinta "Näytä nimeni" (oletuksena yrityksen nimi, B10).
- Kuvan kuvaustekstin kenttä on käytössä vasta, kun kuva on valittu (B9). Kuvan voi vaihtaa tai poistaa (O4).
- Postauksen osoite näytetään tallennuksen jälkeen, eikä se muutu otsikkoa muokatessa (B12).

### Palvelut ja ilmoitukset (007, 008)

- Suomen- ja englanninkieliset kentät ovat rinnakkain; suomenkielinen on pakollinen (P1, I1).
- Palveluiden järjestystä muutetaan Siirrä ylös- ja Siirrä alas -painikkeilla, ei raahaamalla eikä numeroilla (007 O2). Raahaus ei toimi hyvin näppäimistöllä eikä puhelimella.
- Ilmoituksen ajat valitaan päivä- ja kellonaikakentillä Suomen aikana. Näkyy alkaen on oletuksena nyt (008 O1).

### Kyytitilauksen käsittely (009)

- Tilauksessa näkyvät kaikki tiedot ja tila. Hyväksy ja Hylkää ovat näkyvissä vain lippujen mukaan (`canAccept`); menneestä noutoajasta näytetään varoitus (R15).
- Päätös vaatii vahvistuksen, ja vahvistusikkunassa voi kirjoittaa tilaajalle viestin (R13, R14).
- Jos päätöksen sähköposti epäonnistui, sivulla on kehotus soittaa tilaajalle ja numero linkkinä (R12).

## Painikkeiden ja kenttien nimet (A116)

Frontendin testit etsivät painikkeet ja kentät näillä nimillä, joten käännöstiedostossa `fi.json` on käytettävä samoja. Nimeä voi vaihtaa, kun saman muuttaa testiin.

| Missä | Nimet |
|---|---|
| Julkinen sivusto | Valikko, Hallinta, Henkilökunta, Tietosuojaseloste, Evästeasetukset, Hyväksy tilastot, Vain välttämättömät. Kielilinkin nimi alkaa EN tai FI. Englanniksi: Book a ride. |
| Kirjautuminen | Sähköposti, Salasana, Kirjaudu, Kirjaudu ulos |
| Hallinnan valikko | Kalenteri, Muistiinpanot, Autot, Blogi, Kyytitilaukset, Palvelut, Ilmoitukset, Käyttäjät, Oma tili. Englanniksi: Vehicles. |
| Kaikki hallintasivut | Tallenna, Poista, Yritä uudelleen. Lataus on `role="status"`, virhe `role="alert"` ja vahvistus `<dialog>`. |
| Käyttäjät ja oma tili | Lisää työntekijä, Aseta salasana, Nimi, Uusi salasana, Nykyinen salasana, Vaihda salasana, Vaihda sähköposti |
| Kalenteri ja palvelut | Lisää vuoro, Seuraava (viikko), Siirrä alas |
| Autot | Lisää auto, Nimi, Rekisterinumero, Autonumero, Matkustajapaikat, Kuva, Kuvan kuvausteksti, Poista nykyinen kuva |
| Blogi | Uusi postaus, Otsikko, Teksti, Kuva, Kuvan kuvausteksti, Julkaise |
| Kyytitilauslomake | Nimi, Puhelin, Sähköposti, Nouto-osoite, Määränpää, Päivä, Kellonaika, Henkilömäärä, Toivottu auto, Lähetä tilaus. Englanniksi: Send request. |
| Kyytitilauksen käsittely | Hyväksy, Hylkää, Viesti, Hyväksytty |

## Sähköpostit (009)

Sähköpostit lähettää backend ([arkkitehtuuri.md](arkkitehtuuri.md)), joten niiden tekstit ovat backendin pohjissa eivätkä frontendin käännöstiedostoissa. Viesti lähetetään sekä pelkkänä tekstinä että yksinkertaisena HTML:nä ilman kuvia ja ulkoisia tiedostoja. Lähettäjä ja vastausosoite: [asetukset.md](asetukset.md) (A96).

| Viesti | Kenelle | Kieli | Otsikko | Sisältö |
|---|---|---|---|---|
| Uusi kyytitilaus | SuperAdminit | suomi (O9) | Uusi kyytitilaus: ti 23.12. klo 14.30, 2 henkilöä | Noutoaika, henkilömäärä, laite, IP-osoite ja painike Avaa tilaus. Ei tilaajan nimeä, yhteystietoja eikä osoitteita (R7, A40). |
| Kyyti hyväksytty | Tilaaja | lomakkeen kieli | Kyytisi on vahvistettu / Your ride is confirmed | Noutoaika, nouto-osoite, määränpää, SuperAdminin viesti sellaisenaan ja puhelinnumero muutoksia varten (R12, R14) |
| Kyyti hylätty | Tilaaja | lomakkeen kieli | Emme valitettavasti voi ajaa kyytiäsi / We can't take your ride | Noutoaika, SuperAdminin viesti ja kehotus soittaa (R12, R14) |

## Ei-tavoitteet

- Tumma teema, animaatiot ja erikoistehosteet.
- Offline-käyttö, asennettava sovellus (PWA) ja push-ilmoitukset. Kuljettaja ei saa ilmoitusta vuoroista (005 O8).
- Laskuri uusista kyytitilauksista hallinnan valikossa. SuperAdmin saa jokaisesta sähköpostin (R7).
- Kiinteiden tekstien muokkaus sovelluksessa (010 O13).
- Muut kielet kuin suomi ja englanti.
- Mercedeksen tai muun automerkin logot sivuston tunnuksina tai faviconina (A103).

## Kysymykset ja vastaukset

Numerointi jatkuu (edellinen A96). Kirjoita vastaus Vastaus-sarakkeeseen; tyhjä = edetään oletuksella.

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A97 | Mitkä ovat sivuston värit? | Lähes musta ja taksinkeltainen korostus valkoisella pohjalla. Tarkat sävyt valitaan toteutuksessa ja tarkistetaan kontrastimittarilla. | Ei keltaista. Ulkoasun pohja on nykyinen sivusto https://taksimikkeli.com/ (tumma yönsininen ja sininen, fontit Montserrat ja Alata). |
| A98 | Mikä on logo ja favicon? Mercedeksen tähti on Mercedes-Benzin tavaramerkki, eikä sitä voi käyttää yrityksen omana tunnuksena. | Tekstilogo "Taksi Mikkeli" ja yksinkertainen taksikyltin kuvake, joka on myös favicon. Ohjelmoija tekee ensimmäisen version, ja asiakas hyväksyy sen. | Ylänavigaatiossa on VO-LA Vernerin logo (Kuvia/Vola_Verner.png). Favicon: A103. |
| A99 | Mitä kuvia sivustolle tarvitaan, ja kuka ne toimittaa? | Asiakas toimittaa kuvan itsestään (kuljettajan esittely) ja kuvan autosta (oletuskuva hakutuloksiin ja somejakoon). Kunnes kuvat saadaan, esittely on ilman kuvaa ja oletuskuvana on logo. Kaluston kuvat: A119. | Kansiossa Kuvia/ olevat kuvat: niitä käytetään etusivulla yrityksen esittelyssä (Mercedes satamassa) ja kuljettajan esittelyssä (Mikko Muttilainen). |
| A100 | Onko hallinta (kirjautuneen puoli) myös englanniksi? | Kyllä, samoilla käännöstiedostoilla. Kieli valitaan hallinnan ylävalikosta ja muistetaan laitteella; osoitteessa ei ole kieltä, koska hakukone ei näe hallintaa. | Oletus |
| A101 | Mikä sivu aukeaa kirjautumisen jälkeen? | Kalenteri kaikille. Poikkeus: sähköpostin "Avaa tilaus" -linkistä tullut SuperAdmin palaa tilaukseen (009 O10). | Oletus |
| A102 | Miltä kalenteri näyttää? | Tietokoneella viikkonäkymä maanantaista sunnuntaihin, puhelimella yksi päivä kerrallaan. Kuukausinäkymää ei tehdä. | Oletus |
| A103 | Mikä on favicon (selaimen välilehden ja hakutuloksen pieni kuva)? Asiakas haluaa logoksi VO-LA Vernerin kuvan, ja nykyisen sivuston faviconina oleva Mercedeksen tähti on Mercedes-Benzin tavaramerkki. | VOLA-logon sininen tiesymboli neliöksi rajattuna tummalla pohjalla. Ohjelmoija tekee, asiakas hyväksyy. | Oletus. Isommat kuvat kysytään asiakkaalta myöhemmin (A99). |
| A116 | Mitkä ovat painikkeiden ja kenttien tarkat nimet? Testit etsivät ne nimellä, mutta dokumentti nimesi vain osan. | Osion [Painikkeiden ja kenttien nimet](#painikkeiden-ja-kenttien-nimet-a116) taulukko. | Edetään oletuksella (2026-12-24) |
| A118 | Mitä kiinteissä teksteissä lukee, kun asiakas ei ole antanut tekstiä? | Ohjelmoija kirjoittaa luonnoksen, ja asiakas tarkistaa sen ennen julkaisua: tietosuojaseloste (010 O7: asiakas kirjoittaa), kuljettajan esittely ja Usein kysyttyä. Korttimaksusta sanotaan vain, että maksutavan voi kysyä tilatessa, koska asiakas ei ole kertonut maksutapoja. | Edetään oletuksella (2026-12-24) |
| A120 | Miten vuorokauden vuorot näkyvät kalenterissa selkeästi? Asiakas pyysi 2026-12-24 päiviin kellonajat. | Joka päivässä on aikajana 00:00–24:00, jossa vuorot ovat palkkeina kellonaikojensa kohdalla. Vuorojen tiedot ja painikkeet säilyvät aikajanan alla. | Edetään oletuksella (2026-12-24) |
| A121 | Miltä nykyaikaisempi ulkoasu näyttää? Asiakas pyysi 2026-12-25 nykyaikaisempaa ilmettä. | Värit, fontit, logo, tekstit ja osioiden järjestys säilyvät (A97, A98, 010 O3). Sommittelu, kortit, välit, painikkeet ja lomakkeet uudistetaan. | Edetään oletuksella (2026-12-25) |
