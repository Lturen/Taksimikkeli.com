# Taksimikkeli – Domain

Domain-malli kuvaa luokat ja liiketoimintasäännöt riippumatta tallennustavasta (Prisma ja PostgreSQL ovat infrastruktuuria).
Ulkoasu ja julkisen sivun kiinteät tekstit (ja niiden käännökset) kuuluvat UI:hin, eivät tähän. Palvelut ja ilmoitukset ovat SuperAdminin muokattavaa dataa, joten ne ovat domainissa, ja niiden tekstit tallennetaan suomeksi ja englanniksi (A19).

Lähteet: [Tilaus.md](Tilaus.md), [Havainnot.md](Havainnot.md) (A1–A13) ja tämän tiedoston kysymykset (A14–A21, A31–A44 ja A55). Vastaukset A22–A30 ja A45–A54 ovat spekseissä (hakemisto: [specs.md](specs.md)). Asiakkaan nykyisen sivuston perusteella tehdyt vastaukset A56–A65 ovat tiedostossa [Nykyinen-sivusto.md](Nykyinen-sivusto.md). Hakukonenäkyvyyden vastaukset A79 ja A88–A90 ovat tiedostossa [arkkitehtuuri.md](arkkitehtuuri.md).

## Sanasto

| Sana | Koodissa | Yksi lause |
|---|---|---|
| **Käyttäjä** | `User` | Henkilö, joka kirjautuu sähköpostilla ja salasanalla ja jolla on rooli (SuperAdmin tai Admin). |
| **Rooli** | `Role` | `SuperAdmin` (työnantaja) tai `Admin` (työntekijä; A33). |
| **Auto** | `Vehicle` | Yrityksen taksi, jolla on nimi, rekisterinumero, autonumero, paikkamäärä ja tila (Käytössä tai Huollossa). |
| **Autonumero** | `Vehicle.TaxiNumber` | Taksin numero tilausjärjestelmässä (esim. 12944), jolla asiakas tai Kela tilaa juuri tämän auton (A57). |
| **Käännetty teksti** | `LocalizedText` | Teksti suomeksi (pakollinen) ja englanniksi (valinnainen; puuttuessa näytetään suomenkielinen). |
| **Kuljettaja** | `Shift.Driver` | Käyttäjä, jolle vuoro on merkitty. Ei ole rooli: myös SuperAdmin voi ajaa (A36). |
| **Vuoro** | `Shift` | Yhden kuljettajan työvuoro yhdellä autolla tietyllä aikavälillä. |
| **Muistiinpano** | `Note` | Kirjautuneen käyttäjän kirjoittama sisäinen teksti, joka voi liittyä autoon, vuoroon, päivään tai mihin tahansa muuhun aiheeseen. |
| **Aikaväli** | `TimeRange` | Alkamis- ja päättymisaika, jossa alku on ennen loppua. |
| **Blogipostaus** | `BlogPost` | Kirjautuneen käyttäjän julkaisema teksti, jossa voi olla yksi kuva ja jolla on oma osoite. |
| **Osoitetunnus** | `Slug` | Sivun osoitteen loppuosa, joka muodostetaan otsikosta (esim. `kela-kyydit`). Palvelulla ja blogipostauksella on oma, ja kuvan tiedostonimi muodostetaan siitä (P7, B11, B12). Autolla ei ole omaa sivua, joten sen kuvan nimi muodostetaan auton nimestä samalla tavalla. |
| **Kuva** | `Image` | Blogipostaukseen, palveluun tai autoon liitetty kuvatiedosto. Vastaanotetaan JPEG-, PNG- tai WebP-muodossa (enintään 15 MB, A104), tallennetaan WebP:nä ja nimetään sivun osoitetunnuksen tai auton nimen mukaan (B8, B11). |
| **Kyytitilaus** | `RideOrder` | Asiakkaan julkisella lomakkeella lähettämä pyyntö taksikyydistä. |
| **Palvelu** | `ServiceOffering` | SuperAdminin julkiselle sivulle lisäämä kuvaus yrityksen palvelusta (esim. lentokenttäkyydit). |
| **Ilmoitus** | `Announcement` | SuperAdminin etusivulle julkaisema ajankohtainen tiedote, jolla voi olla voimassaoloaika. |
| **Sähköposti** | `Email` | Käyttäjän tunniste kirjautumisessa (A1). |
| **Salasana** | `Password` | Käyttäjän salaisuus. Frontti tiivistää sen ennen lähetystä, ja backend tiivistää frontin tiivisteen vielä bcryptillä. Alkuperäistä salasanaa ei näe backend eikä tietokanta. |
| **Access-token** | `AccessToken` | Lyhytikäinen (15 min) allekirjoitettu JWT, joka lähetetään jokaisen API-pyynnön mukana. Ei tallenneta. |
| **Refresh-token** | `RefreshToken` | Pitkäikäinen (7 pv) kertakäyttöinen token, jolla haetaan uusi access-token. Tallennetaan tiivisteenä. |

Valinnat:
- Asiakkaan "tilaus" on tässä projektissa myös dokumentin nimi (Tilaus.md), joten lomakkeen kautta tuleva pyyntö on **Kyytitilaus**, jotta sanat eivät sekoitu.
- Palvelu on koodissa `ServiceOffering`, koska pelkkä `Service` sekoittuisi Service-kerrokseen.
- Asiakkaan "admin" on työntekijä: koodissa rooli `Admin`, käyttöliittymässä "Työntekijä" (A33).
- "Kuljettaja" tarkoittaa vuoron ajajaa, ei roolia (A36).
- Tunnisteet ovat koodissa englanniksi, kurssin tapaan.

## Luokat

### Käyttäjä
- Id
- Nimi
- Sähköposti (uniikki)
- Salasanan tiiviste (alkuperäistä salasanaa ei tallenneta)
- Rooli (SuperAdmin | Admin)
- Luotu
- Poistettu (aika, tyhjä jos ei poistettu; A6). Poistettu käyttäjä ei voi kirjautua, mutta rivi säilyy, jotta vanhojen vuorojen ja blogipostausten tekijä tiedetään.

### Auto
Seed luo alkutilanteen (Mercedes-Benz E-sarja ja VW Caddy Maxi); sen jälkeen SuperAdmin hallitsee autoja sovelluksessa (A16).
- Id
- Nimi (esim. "Mercedes-Benz E")
- Rekisterinumero (uniikki)
- Autonumero (uniikki; A57, A63)
- Paikkamäärä (matkustajat)
- Tila (Käytössä | Huollossa)
- Kuva (valinnainen; A119: tiedostonimi palvelimella (B11), leveys ja korkeus) ja sen kuvausteksti (Käännetty teksti, valinnainen)
- Poistettu (aika, tyhjä jos ei poistettu; menneet vuorot säilyvät)

### Vuoro
- Id
- Kuljettaja (Käyttäjä, kumpi tahansa rooli; A36)
- Auto (A2)
- Aikaväli (Alkaa, Päättyy)
- Lisätieto (valinnainen; SuperAdminin teksti vuorosta, eri asia kuin Muistiinpano; enintään 500 merkkiä, V10)
- Luonut (Käyttäjä, SuperAdmin)

### Muistiinpano
- Id
- Kirjoittaja (Käyttäjä)
- Sisältö (pelkkää tekstiä)
- Auto (valinnainen)
- Vuoro (valinnainen)
- Päivä (valinnainen)
- Luotu
- Muokattu (tyhjä, jos ei muokattu)

### Blogipostaus
- Id
- Kirjoittaja (Käyttäjä)
- Näytä kirjoittajan nimi (kyllä | ei; oletus ei, jolloin sivustolla näkyy yrityksen nimi)
- Otsikko
- Osoitetunnus (`slug`, uniikki; muodostetaan otsikosta, B12, A89)
- Kieli (fi | en; kieli, jolla postaus on kirjoitettu, oletus fi; B13)
- Sisältö (pelkkää tekstiä)
- Kuva (valinnainen: tiedostonimi palvelimella (B11), leveys, korkeus ja valinnainen kuvausteksti)
- Julkaistu
- Muokattu (tyhjä, jos ei muokattu)

### Kyytitilaus
- Id
- Nimi
- Puhelinnumero
- Tilaajan sähköposti (vahvistusta varten; A41)
- Nouto-osoite
- Määränpää
- Noutoaika (päivä ja kellonaika)
- Henkilömäärä
- Toivottu auto (valinnainen)
- Lisätiedot (valinnainen)
- IP-osoite (asetetaan palvelimella, A11)
- Laite (selaimen ilmoittama laite ja selain, User-Agent; A40)
- Kieli (fi | en; kieli, jolla lomake lähetettiin)
- Suostumus henkilötietojen käsittelyyn (aika, jolloin lähettäjä ruksasi kohdan; A14)
- Luotu
- Tila (Uusi | Hyväksytty | Hylätty)
- Käsittelijä (SuperAdmin, joka hyväksyi tai hylkäsi; tyhjä jos Uusi)
- Käsitelty klo (aika, tyhjä jos Uusi)
- Viesti tilaajalle (valinnainen, R14)
- Vastaus lähetetty tilaajalle (aika, tyhjä jos ei lähetetty)

### Palvelu
- Id
- Otsikko (Käännetty teksti)
- Kuvaus (Käännetty teksti, pelkkää tekstiä)
- Kuva (valinnainen; A20: tiedostonimi palvelimella (B11), leveys ja korkeus) ja sen kuvausteksti (Käännetty teksti, valinnainen)
- Osoitetunnus (`slug`, uniikki; sivun osoitteen loppuosa, esim. `lentokenttakyydit`)
- Järjestysnumero (määrää näyttöjärjestyksen)
- Näkyvissä (kyllä | ei)
- Luotu
- Muokattu (tyhjä, jos ei muokattu)

### Ilmoitus
- Id
- Otsikko (Käännetty teksti)
- Sisältö (Käännetty teksti, pelkkää tekstiä)
- Näkyy alkaen
- Näkyy asti (valinnainen; tyhjä = näkyy, kunnes poistetaan)
- Kirjoittaja (Käyttäjä, SuperAdmin)
- Luotu
- Muokattu (tyhjä, jos ei muokattu)

### Refresh-token
- Id
- Käyttäjä
- Tokenin tiiviste
- Luotu
- Vanhenee (Luotu + 7 pv)
- Mitätöity (aika, tyhjä jos voimassa)
- Korvattu (seuraavan tokenin Id, kun token on käytetty)

## Liiketoimintasäännöt

Paikka-sarake kertoo, missä kerroksessa sääntö valvotaan:
- **Domain** = entiteetti tai value object (sääntö pätee aina, tallennustavasta riippumatta)
- **Service** = sovelluslogiikka eli use case (tarvitsee dataa useammasta entiteetistä tai repositorysta)
- **UI** = vain käyttöliittymän validointi (ei ainoa suoja)
- **DB** = lisäksi tietokannan constraint turvaverkkona

### Käyttäjä
| # | Sääntö | Paikka | Syy |
|---|---|---|---|
| K1 | Sähköposti on uniikki (kirjainkoolla ei väliä, tallennetaan pienillä kirjaimilla). | Service + DB | Tarvitsee haun kaikista käyttäjistä; DB-indeksi estää kilpailutilanteen. |
| K2 | Sähköpostin muoto on kelvollinen: välilyöntien poiston jälkeen enintään 100 merkkiä (asetus), tasan yksi `@`, molemmilla puolilla vähintään yksi merkki, ei välilyöntejä, ja `@`:n jälkeen piste, joka ei ole osan alussa eikä lopussa (A105). | Domain (VO `Email`) | Sääntö yhdessä paikassa; vertailu arvon perusteella. |
| K3 | Salasana on 8–128 merkkiä. | UI | Backend näkee vain frontin tiivisteen, joten pituuden voi tarkistaa vain frontissa ennen tiivistämistä. |
| K3b | Frontti lähettää salasanan SHA-256-tiivisteenä (64 heksamerkkiä). Backend hylkää arvon, joka ei ole tätä muotoa. | Domain (VO `Password`) + UI | Varmistaa, ettei selväkielinen salasana päädy backendiin tai lokeihin. |
| K4 | Backend tiivistää frontilta tulleen arvon vielä bcryptillä ja tallentaa vain sen. | Service + Infrastructure | Ilman tätä frontin tiiviste toimisi salasanana tietokantavuodon jälkeen ("pass-the-hash"). |
| K5 | Vain SuperAdmin voi lisätä ja poistaa työntekijöitä (Admin) ja asettaa heille uuden salasanan. Toista SuperAdminia ei voi poistaa, eikä hänelle voi asettaa salasanaa. | Service | Tilaus; A13, A32. |
| K6 | Käyttäjä voi vaihtaa oman salasanansa antamalla nykyisen salasanan. Vaihtoa ei pakoteta ensimmäisellä kirjautumisella. | Service | A5, A13. Nykyinen salasana estää vaihdon, jos joku pääsee käsiksi avoimeen istuntoon. |
| K7 | Sovelluksessa lisätty käyttäjä saa aina roolin Admin. SuperAdmin luodaan vain palvelimen komentoriviltä, yksi kerrallaan. Käyttöönotossa luodaan kaksi. | Service (komento kutsuu käyttötapausta) | A31. Kukaan ei voi korottaa oikeuksia sovelluksen kautta. |
| K8 | Poisto on pehmeä: käyttäjä merkitään poistetuksi, hänen refresh-tokeninsa mitätöidään ja tulevat vuoronsa poistetaan. Kesken oleva vuoro, menneet vuorot, blogipostaukset ja muistiinpanot säilyvät. | Service (yksi transaktio) | A6, A10, A28. Koskee useaa entiteettiä. |
| K9 | SuperAdminia ei voi poistaa sovelluksessa: ei itseään eikä toista. | Service | A32. Järjestelmässä on aina SuperAdmin. |
| K10 | Poistettu käyttäjä ei voi kirjautua, eikä hänen access-tokeninsa kelpaa. | Service | Käyttäjän tila tarkistetaan jokaisella pyynnöllä (J4). |
| K11 | SuperAdminin unohtunut salasana vaihdetaan vain palvelimella ajettavalla skriptillä. Vaihto mitätöi hänen refresh-tokeninsa (J9) ja poistaa kirjautumisen eston (J10). | Service (skripti kutsuu samaa käyttötapausta) | A24. Kukaan muu ei voi asettaa SuperAdminin salasanaa sovelluksessa. |
| K12 | SuperAdmin voi muokata työntekijän (Admin) nimeä ja sähköpostia. Sähköpostille pätevät K1 ja K2. | Service | A29. Kirjoitusvirheen tai uuden sukunimen voi korjata. |
| K13 | SuperAdmin voi vaihtaa oman sähköpostinsa antamalla nykyisen salasanansa. Sähköpostille pätevät K1 ja K2. Toisen SuperAdminin sähköpostia ei voi vaihtaa. | Service | Asiakkaan lisäys 2026-12-18. Sähköposti on kirjautumistunnus, joten vaihto suojataan kuten salasanan vaihto (K6). |

### Kirjautuminen ja tokenit
| # | Sääntö | Paikka | Syy |
|---|---|---|---|
| J1 | Väärä sähköposti ja väärä salasana antavat saman virheilmoituksen. | Service | Ei paljasteta, mitkä sähköpostit ovat järjestelmässä. |
| J2 | Viiden epäonnistuneen yrityksen jälkeen sähköpostilla ei voi kirjautua 15 minuuttiin. Väärä nykyinen salasana salasanan tai oman sähköpostin vaihdossa (K6, K13) lasketaan samaan rajaan, ja esto koskee myös näitä vaihtoja. | Service | A22, A30. Estää salasanan arvaamisen. |
| J3 | Access-token on voimassa 15 min ja sisältää vain käyttäjän Id:n ja roolin. | Service + Infrastructure | Lyhyt voimassaolo rajoittaa vuotaneen tokenin haittaa. |
| J4 | Jokaisella suojatulla pyynnöllä tarkistetaan, että käyttäjä on olemassa eikä poistettu. Rooli luetaan tietokannasta, ei tokenista. | Service | Poisto tai roolimuutos vaikuttaa heti eikä vasta tokenin vanhetessa. |
| J5 | Refresh-token on voimassa 7 päivää, ja se tallennetaan vain tiivisteenä. | Domain (`RefreshToken`) + Service | Voimassaolo kuuluu tokenille, tiivistys käyttötapaukselle. |
| J6 | Refresh-token on kertakäyttöinen: käytön yhteydessä se korvataan uudella (rotaatio). | Domain + Service (+ DB) | Kilpailutilanne (kaksi samanaikaista uusintaa) vaatii DB-tason suojan. |
| J7 | Jos jo uusimiseen käytetty (korvattu) refresh-token yritetään käyttää uudelleen, käyttäjän kaikki refresh-tokenit mitätöidään. Uloskirjautumisessa tai salasanan vaihdossa mitätöity token vain hylätään. | Service | A27. Korvatun tokenin uudelleenkäyttö tarkoittaa, että token on vuotanut. Vanha laite ei saa katkaista uutta istuntoa. |
| J8 | Uloskirjautuminen mitätöi käytössä olevan refresh-tokenin. | Domain (`RefreshToken.Revoke`) | Tarvitsee vain tokenin itsensä. |
| J9 | Salasanan vaihto (K6) tai uuden salasanan asetus (K5) mitätöi käyttäjän kaikki refresh-tokenit. | Service | Vanha salasana ei saa jättää istuntoja auki. |
| J10 | Uuden salasanan asetus (K5) poistaa käyttäjän kirjautumisen eston (J2). | Service | A23. Työntekijä pääsee töihin odottamatta. |

### Vuoro
| # | Sääntö | Paikka | Syy |
|---|---|---|---|
| V1 | Aikavälin alku on ennen loppua, ja vuoron kesto on enintään 24 h. | Domain (VO `TimeRange`) | Tarvitsee vain vuoron omat tiedot. |
| V2 | Samaa autoa ei voi olla kahdessa päällekkäisessä vuorossa. | Service (+ DB) | A2. Tarvitsee muut vuorot; PostgreSQL:n exclusion constraint estää kilpailutilanteen. |
| V3 | Samalla kuljettajalla ei voi olla kahta päällekkäistä vuoroa. | Service (+ DB) | Sama syy kuin V2. |
| V4 | Vuorossa on aina kuljettaja ja auto. Kuljettaja voi olla Admin tai SuperAdmin. Kuljettaja ja auto eivät saa olla poistettuja, eikä auto saa olla Huollossa. | Domain + Service | A2, A16, A36. Tilan tarkistus tarvitsee repositoryn. |
| V5 | Vain SuperAdmin voi luoda, muokata ja poistaa vuoroja. | Service | A3. |
| V6 | Kaikki kirjautuneet näkevät kaikki vuorot. Julkiselle puolelle vuorot eivät näy. | Service | A3. |
| V7 | Kalenterihaun aikaväli on enintään 62 päivää. | Service | Estää liian raskaan kyselyn. |
| V8 | Päällekkäisyys tarkoittaa, että aikavälit leikkaavat. Vuoro, joka alkaa täsmälleen toisen päättyessä, ei ole päällekkäinen. | Domain (`TimeRange.Overlaps`) | Peräkkäiset vuorot samalla autolla ovat normaali vuoronvaihto. |
| V9 | Vuoroa ei voi luoda menneisyyteen, eikä tulevaa vuoroa siirtää alkamaan menneisyydessä. Kesken olevasta vuorosta voi muuttaa vain päättymisaikaa, eikä uusi aika saa olla menneisyydessä. Ajat ovat minuutin tarkkuudella, ja kuluva minuutti kelpaa. Päättynyttä vuoroa ei voi muokata. Alkanutta vuoroa ei voi poistaa. | Domain (`Shift.Create(…, now)`, `Shift.Update(…, now)`) | A17, A37. Jos kuljettaja sairastuu, vuoro päätetään ja toinen kuljettaja saa uuden vuoron. |
| V10 | Vuoron lisätieto on pelkkää tekstiä ja enintään 500 merkkiä. | Domain | A95 (asetukset.md). Raja on asetus `SHIFT_INFO_MAX_LENGTH`. |

### Muistiinpano
| # | Sääntö | Paikka | Syy |
|---|---|---|---|
| M1 | Sisältö on 1–2500 merkkiä pelkkää tekstiä. | Domain | Pelkkä teksti estää HTML-injektion. |
| M2 | Muistiinpanoon voi liittää auton, vuoron ja päivän. Kaikki ovat valinnaisia, joten muistiinpano voi koskea mitä tahansa. | Domain | A35. |
| M3 | Liitettävän vuoron on oltava olemassa, eikä liitettävä auto saa olla poistettu. | Service | Tarvitsee repositoryt. |
| M4 | Kuka tahansa kirjautunut voi kirjoittaa muistiinpanon, ja kaikki kirjautuneet näkevät kaikki muistiinpanot hallintasivuilla. Sivuston kävijöille ne eivät näy. | Service | A34. |
| M5 | Kirjoittaja voi muokata ja poistaa omansa. SuperAdmin voi poistaa minkä tahansa, mutta ei muokata toisen kirjoittamaa. | Service | A34. Sama periaate kuin blogissa (B4). |
| M6 | Kirjoittaja ja luontiaika asetetaan palvelimella. Muokkaus päivittää vain Muokattu-ajan. | Domain + Service | Asiakas ei voi väärentää tietoja. |
| M7 | Kun vuoro poistetaan, siihen liitetty muistiinpano säilyy ilman vuoroa. Poistetun auton nimi näkyy muistiinpanossa edelleen. | Service + DB | Teksti ei katoa huomaamatta. |

### Auto
| # | Sääntö | Paikka | Syy |
|---|---|---|---|
| C1 | Vain SuperAdmin voi lisätä, muokata ja poistaa autoja sekä vaihtaa auton tilaa. | Service | A16. |
| C2 | Nimi on 1–100 merkkiä, rekisterinumero 1–10 merkkiä (tallennetaan isoilla kirjaimilla), autonumero 1–10 numeroa ja paikkamäärä 1–8. | Domain | Tarvitsee vain auton omat tiedot. Autonumero A63. |
| C3 | Rekisterinumero ja autonumero ovat kumpikin uniikkeja autoissa, joita ei ole poistettu. | Service + DB | A45, A63. Tarvitsee muut autot; DB-indeksi estää kilpailutilanteen. Vahingossa poistetun auton voi lisätä uudelleen. |
| C4 | Huoltoon siirtäminen ei poista auton tulevia vuoroja, mutta kalenteri näyttää niissä varoituksen, ja SuperAdmin siirtää ne toiselle autolle. Huollossa olevalle autolle ei voi lisätä uusia vuoroja (V4). | Service | A16. Vuoroja ei poisteta automaattisesti, jottei kuljettajien työ katoa huomaamatta. |
| C5 | Autoa ei voi poistaa, jos sillä on tulevia vuoroja tai vuoro kesken. Poisto on pehmeä; päättyneet vuorot säilyvät. | Service | A46. Tarvitsee vuorot repositorystä. |
| C6 | Kyytitilauslomakkeella voi toivoa vain autoa, joka on Käytössä eikä poistettu. | Service | Asiakas ei voi toivoa autoa, jota ei ole tarjolla. |
| C7 | Sivuston kaluston kortissa näkyvät auton nimi, paikkamäärä, autonumero ja kuva, jos autolla on kuva, ei rekisterinumeroa eikä tilaa. Huollossa oleva auto näkyy normaalisti, poistettu ei näy. | Service (johdettu) + UI | A57, A64, A119. Autonumerolla asiakas tilaa tietyn auton; huoltotieto on sisäinen. |
| C8 | Auton kuva on valinnainen, ja sille pätevät samat säännöt kuin blogin kuvalle (B2, B7–B9, B11). Auton poisto poistaa myös kuvan. | Domain + Service + Infrastructure | A119. Poistettu auto näkyy enää vanhoissa vuoroissa nimellä, joten kuvaa ei tarvita. |

### Blogipostaus
| # | Sääntö | Paikka | Syy |
|---|---|---|---|
| B1 | Otsikko on 1–150 merkkiä ja sisältö 1–10 000 merkkiä. Sisältö on pelkkää tekstiä. | Domain | Tarvitsee vain postauksen omat tiedot. Pelkkä teksti estää HTML-injektion. |
| B2 | Kuva on valinnainen. Sallitut tyypit ovat JPEG, PNG ja WebP, ja alkuperäisen tiedoston koko on enintään 15 MB (A104). Tyyppi tarkistetaan tiedoston sisällöstä, ei pelkästä päätteestä. | Domain (tyyppi ja koko) + Infrastructure (sisällön tunnistus) | Tilaus; A7, raja muutettu A104 (asetukset.md): puhelimen kuvat ovat usein yli 5 MB, ja tallennettava kuva pienennetään joka tapauksessa (B8). Pääte on helppo väärentää. |
| B3 | Kuka tahansa kirjautunut käyttäjä voi julkaista postauksen. | Service | Tilaus: työntekijät kirjoittavat blogia. |
| B4 | Kirjoittaja voi muokata ja poistaa oman postauksensa. SuperAdmin voi poistaa minkä tahansa postauksen, mutta ei muokata toisen kirjoittamaa. | Service | A4. |
| B5 | Kirjoittaja ja julkaisuaika asetetaan palvelimella. Muokkaus päivittää vain Muokattu-ajan. | Domain + Service | Asiakas ei voi väärentää tietoja. |
| B6 | Kuka tahansa voi lukea postauksia kirjautumatta. Poistetun käyttäjän postaukset säilyvät näkyvissä samalla nimellä kuin ennen poistoa (B10). | Service | A4, A6. |
| B7 | Postauksen poisto tai kuvan vaihto poistaa myös vanhan kuvatiedoston. | Service + Infrastructure | Levylle ei jää orpoja tiedostoja. |
| B8 | Kuvasta poistetaan sijaintitieto ja muut piilotiedot ennen tallennusta. Kuva säilyy oikein päin. Kuva tallennetaan aina WebP-muodossa ja pienennetään enimmäisleveyteen (asetus, oletus 1600 px); pienempää kuvaa ei suurenneta. Alkuperäistä tiedostoa ei säilytetä. | Infrastructure | A50, A90. Puhelimen kuvassa voi olla tarkka kuvauspaikka, esim. asiakkaan kotipiha. Kevyt kuva nopeuttaa sivua, mikä vaikuttaa hakusijoitukseen. |
| B9 | Kuvalle voi antaa kuvaustekstin ruudunlukijoita varten, enintään 150 merkkiä. Ilman kuvaa sitä ei voi antaa. | Domain | A51. Saavutettavuus. |
| B10 | Postauksessa näkyy yrityksen nimi, ellei kirjoittaja valitse oman nimensä näyttämistä. Valintaa voi muuttaa muokkaamalla. Jos nimi on piilotettu, sitä ei palauteta julkisessa rajapinnassa. Kirjautuneet näkevät kirjoittajan aina. | Domain + Service | Asiakkaan lisäys 2026-12-18. SuperAdminin on tiedettävä, kuka postauksen teki. |
| B11 | Kuvan tiedostonimi muodostetaan sen sivun osoitetunnuksesta, jolle kuva kuuluu: palvelun kuva `palvelut/<osoitetunnus>.webp`, blogin kuva `blogi/<osoitetunnus>.webp`. Autolla ei ole sivua, joten tunnus muodostetaan auton nimestä samoin (P7): `autot/<tunnus>.webp`. Kun kuva vaihdetaan, nimeen lisätään seuraava vapaa numero (`kela-kyydit-2.webp`). Kerran käytettyä nimeä ei käytetä samalla sivulla tai autolla uudelleen, vaikka kuva olisi välillä poistettu (A112). Lähetetyn tiedoston nimeä ei käytetä. Tallennetun kuvan nimi ei muutu, vaikka otsikkoa tai auton nimeä muokataan. | Domain (nimen muodostus) + Service (vapaa numero) + Infrastructure (tallennus) | A79, A88, A119. Kuvan nimi kertoo hakukoneelle, mitä kuvassa on. Uusi nimi vaihdettaessa estää selainta ja hakukonetta näyttämästä vanhaa kuvaa välimuistista. |
| B12 | Postauksen osoitetunnus muodostetaan otsikosta samoin kuin palvelun (P7): pienet kirjaimet, ä ja å → a, ö → o, muut merkit väliviivoiksi, ja varatun tunnuksen perään lisätään numero. Tunnus ei muutu, vaikka otsikkoa muokataan. Osoite on `/blogi/<osoitetunnus>`. | Domain + Service + DB | A89. Hakukoneiden ja jaettujen linkkien osoite ei katkea. |
| B13 | Kirjoittaja valitsee postauksen kielen (suomi tai englanti, oletus suomi). Postaus näkyy kummankin kielen polulla samalla tekstillä, ja sivun `canonical`-linkki osoittaa kirjoituskielen polkuun. | Domain + UI | A21, A89. Hakukone ei tulkitse samaa tekstiä kahdessa osoitteessa kaksoissisällöksi. |

### Kyytitilaus
| # | Sääntö | Paikka | Syy |
|---|---|---|---|
| R1 | Nimi, puhelinnumero, sähköposti, nouto-osoite, määränpää, noutoaika ja henkilömäärä ovat pakollisia. Toivottu auto ja lisätiedot ovat valinnaisia. Sähköpostin muoto on kelvollinen (VO `Email`). | Domain + UI | A11, A41, A42. |
| R2 | Noutoaika on vähintään 2 tuntia ja enintään 3 kuukautta nykyhetkestä. Rajat ovat asetuksia. | Domain (`RideOrder.Create(…, now)`) | A68. SuperAdmin ehtii nähdä tilauksen; kiireellinen kyyti tilataan puhelimella. Tarvitsee vain tilauksen ajan ja kellonajan. |
| R3 | Henkilömäärä on vähintään 1 ja enintään suurimman käytössä olevan auton paikkamäärä. Jos auto on toivottu, enintään sen paikkamäärä. | Service | Tarvitsee autot repositorystä. |
| R4 | Kuka tahansa voi lähettää kyytitilauksen kirjautumatta. | Service | A8. |
| R5 | IP-osoite, laite ja luontiaika asetetaan palvelimella, ei lomakkeelta. Laite on selaimen oma ilmoitus, joten se on vain suuntaa antava. | Service | A11, A40. |
| R6 | Samasta IP-osoitteesta voi lähettää enintään 5 kyytitilausta tunnissa. | Service | Estää lomakespämmin; IP-osoitteelle tulee samalla käyttötarkoitus. |
| R7 | Tallennuksen jälkeen kyytitilauksesta lähetetään sähköposti kaikille SuperAdmineille, ei vuorossa olevalle kuljettajalle. Viestissä ovat noutoaika, henkilömäärä, laite, IP-osoite ja "Avaa tilaus" -painike. Jos lähetys epäonnistuu, tilaus säilyy silti. | Service + Infrastructure | asiakas 2026-12-18, A40. SuperAdmin päättää kyydeistä. Sähköposti on muistutus; tilaus itse on järjestelmässä. |
| R8 | Vain SuperAdmin näkee kyytitilaukset. Uuden tilauksen voi hyväksyä tai hylätä (R11). Kumpikaan ei palaa uudeksi. | Domain (`RideOrder.Accept`, `RideOrder.Reject`) + Service | asiakas 2026-12-18, A44. Tilaajan henkilötiedot näkyvät vain sille, joka ne käsittelee. Tilasiirtymä kuuluu entiteetille, oikeus käyttötapaukselle. |
| R9 | Lähettäjän on hyväksyttävä henkilötietojen käsittely (valintaruutu ja linkki tietosuojaselosteeseen) ennen lähetystä. Hyväksymisaika tallennetaan. | Domain + UI | A14. Ilman suostumusta tilausta ei voi luoda. |
| R10 | Kyytitilaus (myös IP-osoite, laite ja sähköposti) poistetaan automaattisesti, kun luonnista on kulunut 1 kuukausi. | Service (ajastettu tehtävä) | A14. Henkilötietoja ei säilytetä tarpeettomasti. |
| R11 | Vain SuperAdmin voi hyväksyä tai hylätä uuden kyytitilauksen. Vain ensimmäinen päätös jää voimaan, ja sen tekijä tallennetaan. | Domain + Service (+ DB) | asiakas 2026-12-18, A44. SuperAdmineja on useita, eikä tilaaja saa saada kahta eri päätöstä. |
| R12 | Päätöksen jälkeen tilaajalle lähetetään sähköposti, että tilaus on hyväksytty tai hylätty, lomakkeen kielellä. Viestissä on myös SuperAdminin viesti, jos hän kirjoitti sellaisen (R14). Jos lähetys epäonnistuu, päätös säilyy ja järjestelmä kehottaa päätöksen tekijää soittamaan tilaajalle. | Service + Infrastructure | asiakas 2026-12-18, A41, A44. Tilaaja ei saa jäädä ilman tietoa. |
| R13 | Sähköpostin "Avaa tilaus" -painike avaa tilauksen järjestelmässä. Päätös vaatii SuperAdminin kirjautumisen ja vahvistuksen; pelkkä linkin avaaminen ei hyväksy eikä hylkää mitään. | Service + UI | A43. Sähköpostiohjelmat avaavat linkkejä automaattisesti tarkistusta varten, ja viestin voi välittää eteenpäin. |
| R14 | SuperAdmin voi kirjoittaa päätökseen viestin tilaajalle, esimerkiksi hinnan tai hylkäyksen syyn. Viesti on valinnainen, enintään 1000 merkkiä, eikä sitä käännetä. | Domain + UI | asiakas 2026-12-18. Pituus on oletus. |
| R15 | Uutta tilausta, jonka noutoaika on mennyt, ei voi hyväksyä, mutta sen voi hylätä. | Domain (`RideOrder.Accept(now)`) | A70. Mennyttä kyytiä ei voi enää luvata, mutta tilaajan on saatava tieto. |

### Palvelu
| # | Sääntö | Paikka | Syy |
|---|---|---|---|
| P1 | Otsikko on 1–100 merkkiä ja kuvaus 1–2000 merkkiä, molemmat kummallakin kielellä. Suomenkielinen on pakollinen, englanninkielinen valinnainen. Kuvaus on pelkkää tekstiä. | Domain (VO `LocalizedText`) | A19. Pelkkä teksti estää HTML-injektion. |
| P5 | Kuva on valinnainen, ja sille pätevät samat säännöt kuin blogin kuvalle (B2, B7–B9, B11). | Domain + Infrastructure | A20, A88. |
| P2 | Vain SuperAdmin voi lisätä, muokata, piilottaa ja poistaa palveluita. | Service | Asiakkaan lisäys. |
| P3 | Julkisella sivulla näkyvät vain näkyvissä olevat palvelut järjestysnumeron mukaan. | Service (johdettu) | Piilotuksella palvelun voi poistaa näkyvistä menettämättä tekstiä. |
| P4 | Palvelun suomenkielinen otsikko on uniikki (kirjainkoolla ei väliä). | Service + DB | Sama palvelu ei näy kahdesti. |
| P6 | Jokaisella palvelulla on oma sivu, jonka ainoa H1-otsikko on palvelun otsikko. Näkyvissä oleva palvelu saa automaattisesti linkin sivuston navigaation Palvelut-valikkoon. | UI + Service (johdettu) | Asiakkaan lisäys 2026-12-18, A53. Parantaa hakukonenäkyvyyttä. |
| P7 | Osoitetunnus muodostetaan suomenkielisestä otsikosta palvelua luotaessa: pienet kirjaimet, ä ja å → a, ö → o, muut merkit väliviivoiksi. Jos tunnus on käytössä, perään lisätään numero. Jos otsikossa ei ole yhtään kelpaavaa merkkiä (esim. "!!!"), tunnus on `sivu` (A111). Tunnus ei muutu, vaikka otsikkoa muokataan. | Domain + Service + DB | Hakukoneiden ja asiakkaiden tallentamat linkit eivät katkea. |
| P8 | Palvelun sivulla on oma selaimen otsikko ja hakutuloksen kuvaus, jotka muodostetaan palvelun otsikosta ja kuvauksen alusta sivun kielellä. | UI | Hakukone näyttää nämä hakutuloksessa. SuperAdmin ei tarvitse erillisiä kenttiä. |

### Ilmoitus
| # | Sääntö | Paikka | Syy |
|---|---|---|---|
| I1 | Otsikko on 1–100 merkkiä ja sisältö 1–2000 merkkiä, suomeksi pakollisena ja englanniksi valinnaisena. Sisältö on pelkkää tekstiä. | Domain (VO `LocalizedText`) | A19. |
| I2 | Jos Näkyy asti on annettu, se on Näkyy alkaen -ajan jälkeen. | Domain (`Announcement.Create`) | Tarvitsee vain ilmoituksen omat ajat. |
| I3 | Vain SuperAdmin voi lisätä, muokata ja poistaa ilmoituksia. | Service | Asiakkaan lisäys. |
| I4 | Etusivulla näkyvät ilmoitukset, joiden voimassaolo kattaa nykyhetken, uusin ensin (Näkyy alkaen -ajan mukaan), enintään 5. | Domain (`Announcement.IsVisible(now)`) + Service | Näkyvyys riippuu kellosta, joten se lasketaan, ei tallenneta. Enimmäismäärä A66. |
| I5 | Kirjoittaja ja luontiaika asetetaan palvelimella. | Service | Asiakas ei voi väärentää tietoja. |

## Value objectit

| Käsite | Päätös | Perustelu |
|---|---|---|
| `Email` | **VO** | Sisältää validoinnin (K2) ja normalisoinnin (pienet kirjaimet, K1). |
| `Password` | **VO** | Sisältää frontin tiivisteen muototarkistuksen (K3b). Elää vain pyynnön ajan; tallennetaan vain bcrypt-tiiviste. |
| `TimeRange` (Alkaa + Päättyy) | **VO** | Alku ja loppu kuuluvat aina yhteen. Sisältää keston (V1) ja päällekkäisyystarkistuksen (V2, V3, V8). |
| `Slug` | **VO** | Sisältää osoitetunnuksen muodostuksen otsikosta (P7, B12) ja kuvan tiedostonimen pohjan (B11). Sama sääntö palveluille ja blogille. |
| `LocalizedText` (fi, en) | **VO** | Suomi ja englanti kuuluvat aina yhteen. Sisältää säännön "suomi pakollinen" ja valinnan näytettävästä kielestä (englanti puuttuu → suomi). |
| `VehicleStatus` | **Enum** | Käytössä tai Huollossa. |
| `Role` | **Enum** | Kaksi kiinteää arvoa, ei omaa logiikkaa. |
| Puhelinnumero | **Primitiivi (string)** | Muodon tarkistus UI:ssa riittää toistaiseksi. VO, jos muodolle tulee sääntöjä. |
| IP-osoite | **Primitiivi (string)** | Vain tallennettava tieto ja R6:n avain. |

Entiteetit (oma identiteetti, elinkaari): Käyttäjä, Auto, Vuoro, Muistiinpano, Blogipostaus, Kyytitilaus, Palvelu, Ilmoitus, Refresh-token.

## Johdetut näkymät

Näitä ei tallenneta, vaan ne lasketaan kyselyhetkellä.

### Vuorokalenteri
Syöte: aikaväli (enintään 62 pv, V7). Palauttaa vuorot, jotka leikkaavat aikaväliä, ja jokaisesta kuljettajan nimen ja auton. Poistettujen kuljettajien alkaneet vuorot näkyvät nimellä. Samalla näytetään vuoroihin liitetyt muistiinpanot ja aikavälin päiville merkityt muistiinpanot (M2).

### Autot nyt ajossa
Syöte: nykyhetki. Auto on ajossa, jos sillä on vuoro, jonka aikaväli kattaa nykyhetken. Huollossa oleva auto näytetään erikseen.

### Vuorot huollossa olevalla autolla
Tulevat vuorot, joiden auto on Huollossa (C4). Näytetään SuperAdminille varoituksena kalenterissa.

### Etusivun ilmoitukset
Syöte: nykyhetki. Ilmoitukset, joilla Näkyy alkaen ≤ nyt ja (Näkyy asti tyhjä tai > nyt), uusin ensin, enintään 5 (I4).

### Kalusto sivustolla
Autot, joita ei ole poistettu, nimen mukaan. Jokaisesta nimi, paikkamäärä, autonumero ja kuva, jos autolla on kuva (C7).

### Julkiset palvelut
Näkyvissä olevat palvelut järjestysnumeron mukaan (P3). Samasta listasta muodostuvat navigaation Palvelut-valikon linkit (P6).

### Blogin etusivu
Uusimmat postaukset julkaisuajan mukaan, uusin ensin, sivutettuna. Jokainen postaus linkittää omaan osoitteeseensa (B12).

### Sivukartta
Näkyvissä olevat palvelut ja kaikki blogipostaukset osoitteineen molemmilla kielillä sekä niiden muokkausajat ([arkkitehtuuri.md](arkkitehtuuri.md), Hakukonenäkyvyys).

## Kysymykset ja vastaukset

Numerointi jatkuu Havainnot.md:n kysymyksistä (A1–A13). Kirjoita vastaus Vastaus-sarakkeeseen; tyhjä = edetään oletuksella.

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A14 | Kuinka kauan kyytitilaukset ja niiden IP-osoitteet säilytetään? IP-osoite on henkilötieto (GDPR), joten säilytysaika kerrotaan tietosuojaselosteessa. | 12 kuukautta, sitten poistetaan automaattisesti. | Säilytetään 1kk, ei kerrota erikseen että sailytetään ip osoitetta, kerrotaan että keretään henkilötietoja, ns. tämä perus laatikko mikä pyydetään tilaajaa ruksaamaan ennen lomakkeen lähetystä |
| A15 | Voiko poistetun työntekijän sähköpostilla lisätä uuden käyttäjän (esim. työntekijä palaa)? | Ei, K1 koskee myös poistettuja. | Ei |
| A16 | Hallitaanko autoja sovelluksessa (lisäys, muokkaus), vai riittääkö seed? | Seed riittää. | Auto voidaan lisätä tai poistaa superadminin johdosta, auto voidaan laittaa myös huoltoon |
| A17 | Voiko vuoron luoda menneisyyteen (jälkikirjaus)? | Kyllä. | Ei |
| A18 | Tarvitseeko kuljettaja ilmoituksen, kun hänelle lisätään vuoro? | Ei. | Ei |
| A19 | Kirjoitetaanko palvelut ja ilmoitukset sekä suomeksi että englanniksi (A9)? | Vain suomeksi; englanti koskee käyttöliittymän kiinteitä tekstejä. | Kaikki voidaan vaihtaa kielille suomi tai englanti |
| A20 | Tarvitaanko palveluun kuva tai hinta? | Ei. | Kuva voidaan lisätä, muttei pakollinen |
| A21 | Kirjoitetaanko myös blogipostaukset kahdella kielellä (A19: "kaikki")? | Ei: postaus näytetään kielellä, jolla se on kirjoitettu. Kuljettajalle kahden kielen vaatiminen olisi raskasta. | Kirjoitetaan blogi postaus vain kielellä jonka blogaaja sinne syöttää. |
| A31 | Miten kaksi SuperAdminia luodaan? | Molemmat seedillä, omilla tunnuksillaan. | Luodaan komentoriviltä |
| A32 | Voiko SuperAdmin poistaa toisen SuperAdminin tai asettaa tälle salasanan? | Ei kumpaakaan. | Ei kumpaakaan |
| A33 | Vaihdetaanko roolin nimi `Driver` → `Admin`? | Kyllä, käyttöliittymässä "Työntekijä". | Vaihdetaan |
| A34 | Mitä muistiinpanot ovat ja kuka ne näkee? | Sisäisiä tekstejä, jotka kaikki kirjautuneet näkevät. Kirjoittaja muokkaa ja poistaa omansa, SuperAdmin voi poistaa kaikki. | Kaikki näkevät muistiinpanot |
| A35 | Liittyykö muistiinpano kalenterin päivään? | Päivä on valinnainen. | Voi liittyä autoihin, vuoroihin, mihin vain |
| A36 | Voiko SuperAdminille merkitä vuoron? | Kyllä. | Kyllä voi |
| A37 | Voiko SuperAdmin muokata jo alkanutta vuoroa? | Kyllä, vain päättymisaikaa. | Kyllä voi muokata alkanutta vuoroa |
| A38 | Kenelle sähköposti lähtee: sille, joka on vuorossa tilauksen saapuessa, vai sille, joka on vuorossa toivottuna noutoaikana? Entä jos vuorossa on kaksi kuljettajaa? | Tilauksen saapuessa vuorossa oleville, molemmille jos heitä on kaksi. | Se, joka on vuorossa tilauksen saapuessa. Tilaus tallentuu järjestelmään, josta kaikki adminit näkevät sen. Sähköposti on ilmoitus, jottei kyyti mene ohi ajon aikana |
| A39 | Kenelle sähköposti lähtee, jos kukaan ei ole vuorossa (esim. yöllä)? | SuperAdmineille. Muulloin SuperAdmin näkee tilauksen vain järjestelmässä. | SuperAdminit |
| A40 | Mitä sähköpostissa lukee? Viesti jää postilaatikkoon, vaikka tilaus poistetaan järjestelmästä kuukauden jälkeen (R10). | Noutoaika, henkilömäärä ja linkki tilaukseen. Nimi, puhelinnumero ja osoitteet näkyvät vain järjestelmässä. | Oletus + laite, jolta lomake lähetettiin, ja IP-osoite |
| A41 | Miten asiakas saa tietää, että kyyti on vahvistettu? Lomakkeella kysytään puhelinnumero, ei sähköpostia. | Kuljettaja soittaa asiakkaalle. Lomake kertoo, että pyyntö on vastaanotettu ja kyyti vahvistetaan puhelimitse. | Kuljettaja hyväksyy kyydin sähköpostissa tai järjestelmässä olevalla "Hyväksy kyyti" -toiminnolla, ja tilaajalle lähtee sähköposti, että kyyti on hyväksytty |
| A42 | Onko tilaajan sähköposti pakollinen lomakkeella? Ilman sitä vahvistusta ei voi lähettää. | Kyllä. | Kyllä |
| A43 | Vaatiiko sähköpostin "Hyväksy kyyti" -painike kirjautumisen? | Kyllä. Painike avaa tilauksen, ja hyväksyntä vahvistetaan yhdellä painalluksella. Kirjautuminen säilyy puhelimessa 7 päivää käytöstä, joten salasanaa kysytään harvoin. | Kyllä |
| A44 | Mitä tapahtuu, jos kukaan ei voi ottaa kyytiä? | Järjestelmässä on myös "Hylkää kyyti", josta tilaajalle lähtee sähköposti. Se korvaisi tilan Käsitelty. | Oletus |
| A55 | Miten kuljettaja saa tiedon hyväksytystä kyydistä, kun hän ei näe tilauksia eikä saa niistä sähköpostia? | SuperAdmin kertoo kyydistä kuljettajalle itse (esim. puhelimella). Järjestelmä ei välitä tietoa. | SuperAdmin kertoo itse |
| A105 | Mikä on "kelvollinen" sähköpostin muoto (K2)? Sääntö ei kerro sitä, ja testi tarvitsee rajan. | Alusta ja lopusta poistetaan välilyönnit, ja kirjaimet muutetaan pieniksi (K1). Sen jälkeen: enintään 254 merkkiä, tasan yksi `@`, molemmilla puolilla vähintään yksi merkki, ei välilyöntejä, ja `@`:n jälkeisessä osassa on piste, joka ei ole osan alussa eikä lopussa (esim. `matti@taksimikkeli.com`). Ei tarkisteta, onko osoite oikeasti olemassa. || Enintään 100 merkkiä; muuten oletus: `@` pakollinen ja sen jälkeen piste (2026-12-24) |
| A111 | Mikä on osoitetunnus, kun otsikossa ei ole yhtään kelpaavaa merkkiä (esim. "!!!" tai pelkkä emoji; P7, B12)? | `sivu`, ja seuraava samanlainen saa numeron (`sivu-2`). | Edetään oletuksella (2026-12-24) |
| A112 | Voiko kuvan nimeä käyttää uudelleen, kun kuva on vaihdettu tai poistettu (B11)? Selain säilyttää kuvan välimuistissa, joten samalla nimellä näkyisi vanha kuva. | Ei. Postaus ja palvelu muistavat seuraavan numeron (`nextImageNumber`). Auto toimii samoin (A119). Jäljelle jää yksi tapaus: jos postaus poistetaan ja samannimiseen uuteen lisätään kuva, aiemmin sivulla käynyt voi nähdä vanhan kuvan. | Edetään oletuksella (2026-12-24) |

**Muutos 2026-12-18:** asiakas päätti, että kyytitilauksen ilmoitus menee vain SuperAdmineille ja vain he näkevät, hyväksyvät ja hylkäävät tilaukset. Päätös korvaa vastaukset A38 ja A39 sekä vastauksen A41 siltä osin, että kuljettaja hyväksyy kyydin. Voimassa ovat säännöt R7, R8 ja R11–R14.
