# 002 – Tokenit ja uloskirjautuminen

Lähteet: [Tilaus.md](../Tilaus.md), [Domain.md](../Domain.md). Kirjautuminen: [001](001-kirjautuminen.md).

Tilaus: "Käytetään tokeneita, jwb, accestoken, refreshtoken."

Merkinnät: pelkkä A1, A2… on hyväksymiskriteeri. Asiakkaan vastaukseen viitataan muodossa "vastaus A1".

## Tavoite

Kirjautunut käyttäjä pysyy kirjautuneena ilman, että salasanaa kysytään jatkuvasti. Vuotaneesta tokenista on mahdollisimman vähän haittaa, ja käyttäjän poisto vaikuttaa heti.

Access-token on lyhytikäinen ja kulkee jokaisen pyynnön mukana. Refresh-token on pitkäikäinen, ja sillä haetaan uusi access-token. Uusiminen tarkoittaa tätä hakua.

## Oletukset

| # | Oletus | Tila |
|---|---|---|
| O1 | Access-token on voimassa 15 min ja refresh-token 7 päivää. Token on vanhentunut täsmälleen päättymishetkellä. | Kestot odottavat asiakkaan vahvistusta |
| O2 | Uusiminen antaa uuden refresh-tokenin, joka on voimassa 7 päivää uusimisesta. Kirjautuminen vanhenee siis vasta, kun sovellusta ei käytetä 7 päivään. | Odottaa asiakkaan vahvistusta |
| O3 | Käyttäjä voi olla kirjautuneena usealla laitteella. Jokaisella kirjautumisella on oma refresh-token. | Päätetty |
| O4 | Uloskirjautuminen koskee vain käytössä olevaa laitetta (J8). | Päätetty |
| O5 | Access-tokenia ei tallenneta, joten sitä ei voi mitätöidä. Uloskirjautumisen ja salasanan vaihdon jälkeen se kelpaa enintään 15 min. Frontti unohtaa sen heti. Poistetun käyttäjän access-token lakkaa toimimasta heti (K10). | Päätetty |
| O6 | Uloskirjautuminen onnistuu aina käyttäjän kannalta, vaikka refresh-token olisi jo vanhentunut. | Päätetty |
| O7 | Voimassaolo lasketaan palvelimen kellosta. | Päätetty |

## Käyttäjätarinat

- Työntekijänä haluan pysyä kirjautuneena työpäivän ajan, jotta en syötä salasanaa jatkuvasti.
- Työntekijänä haluan kirjautua ulos yhteiseltä laitteelta, jotta muut eivät pääse tililleni.
- SuperAdminina haluan, että poistamani työntekijä menettää pääsyn heti.

## Hyväksymiskriteerit

### Onnistuneet tilanteet

**A1. Suojattu pyyntö**
- Given työntekijä on kirjautunut kello 10:00
- When hän avaa vuorokalenterin kello 10:14
- Then pyyntö hyväksytään (J3, J4)

**A2. Access-tokenin sisältö**
- Given käyttäjä on kirjautunut
- When hänen access-tokeninsa sisältö luetaan
- Then käyttäjästä on siinä vain Id ja rooli, ei nimeä eikä sähköpostia (J3)

**A3. Uusiminen**
- Given access-token on vanhentunut ja refresh-token on voimassa
- When frontti uusii tokenin
- Then käyttäjä saa uuden access-tokenin ja uuden refresh-tokenin, ja vanha refresh-token merkitään korvatuksi (J6)

**A4. Uusiminen ei näy käyttäjälle**
- Given access-token vanhenee, kun käyttäjä on sovelluksessa
- When hän avaa seuraavan sivun
- Then sivu avautuu ilman uutta kirjautumista (J6)

**A5. Refresh-tokenin raja-arvo**
- Given refresh-token on luotu ma 10:00
- When se uusitaan seuraavana maanantaina kello 09:59
- Then uusiminen onnistuu (J5)

**A6. Vain tiiviste tallennetaan**
- Given käyttäjä on kirjautunut
- When hänen refresh-tokeninsa rivi luetaan tietokannasta
- Then rivillä on vain tokenin tiiviste (J5)

**A7. Kaksi laitetta**
- Given työntekijä on kirjautunut puhelimella ja tietokoneella
- When hän kirjautuu ulos tietokoneella
- Then tietokoneen refresh-token mitätöidään, ja puhelin pysyy kirjautuneena (J8, O3, O4)

**A8. Rooli luetaan tietokannasta**
- Given access-tokenissa on rooli SuperAdmin, mutta tietokannassa käyttäjä on Admin
- When hän tekee SuperAdminin toiminnon
- Then toiminto hylätään, koska tietokannan rooli ratkaisee (J4)

**A9. Uloskirjautuminen vanhentuneella tokenilla**
- Given refresh-token on vanhentunut
- When käyttäjä kirjautuu ulos
- Then hän päätyy kirjautumattomaan tilaan ilman virheilmoitusta (J8, O6)

**A10. Kaksi välilehteä**
- Given sovellus on auki kahdessa välilehdessä, ja access-token on vanhentunut
- When molemmat välilehdet tekevät pyynnön yhtä aikaa
- Then frontti uusii tokenin vain kerran, molemmat pyynnöt onnistuvat ja käyttäjä pysyy kirjautuneena (J6, J7, vastaus A25)

### Hylkäykset

"Kirjautuminen vaaditaan" tarkoittaa, että frontti ohjaa käyttäjän kirjautumissivulle.

| # | Given | When | Then | Sääntö |
|---|---|---|---|---|
| H1 | Käyttäjä ei ole kirjautunut | suojattu pyyntö ilman access-tokenia | hylätään: kirjautuminen vaaditaan | J4 |
| H2 | Access-tokenin sisältöä on muutettu tai se on allekirjoitettu väärällä avaimella | suojattu pyyntö | hylätään: kirjautuminen vaaditaan | J3 |
| H3 | Käyttäjä on kirjautunut kello 10:00 | suojattu pyyntö samalla access-tokenilla kello 10:15 | hylätään: access-token on vanhentunut, frontti uusii sen (A3) | J3 |
| H4 | Refresh-token on luotu ma 10:00 | uusitaan seuraavana maanantaina kello 10:00 | hylätään: kirjautuminen vaaditaan | J5 |
| H5 | – | uusitaan tokenilla, jota ei ole järjestelmässä | hylätään: kirjautuminen vaaditaan | J5 |
| H6 | Refresh-token on jo käytetty uusimiseen | sama token käytetään uudelleen | hylätään, ja käyttäjän kaikki refresh-tokenit mitätöidään | J6, J7 |
| H7 | Käyttäjä on kirjautunut ulos | uusitaan mitätöidyllä tokenilla | hylätään: kirjautuminen vaaditaan. Muiden laitteiden istunnot säilyvät | J7, J8 |
| H8 | Käyttäjä on poistettu, ja hänen access-tokeninsa on vielä voimassa | suojattu pyyntö | hylätään: kirjautuminen vaaditaan | J4, K10 |
| H9 | Käyttäjä on poistettu | uusitaan hänen refresh-tokenillaan | hylätään: kirjautuminen vaaditaan | K10 |
| H10 | Käyttäjän salasana on vaihdettu tai asetettu uudelleen | uusitaan ennen vaihtoa saadulla refresh-tokenilla | hylätään: kirjautuminen vaaditaan. Vaihdon jälkeen alkaneet istunnot säilyvät | J7, J9 |
| H11 | Sama refresh-token lähetetään kahdessa samanaikaisessa pyynnössä | molemmat saapuvat | enintään toinen onnistuu; toinen on uudelleenkäyttö (H6) | J6, J7 |

## Ei-tavoitteet

Tämä speksi ei kata seuraavia:

- Kirjautuminen ja kirjautumisen esto ([001](001-kirjautuminen.md)).
- Salasanan vaihto ja käyttäjän poisto toimintoina (003). Tässä kuvataan vain niiden vaikutus tokeneihin.
- Tokenien säilytyspaikka selaimessa ([ADR 0002](../adr/0002-tokenien-sailytys.md)).
- Lista omista laitteista ja "kirjaudu ulos kaikkialta" -painike.
- Vanhentuneiden refresh-token-rivien siivous tietokannasta.
- Reitit, kentät ja statuskoodit (rajapinta.md).

## Kysymykset ja vastaukset

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A25 | Jos kaksi selaimen välilehteä uusii saman tokenin yhtä aikaa, J7 tulkitsee sen vuodoksi ja kirjaa käyttäjän ulos kaikkialta. Miten tämä estetään? | Frontti tekee vain yhden uusimisen kerrallaan, myös välilehtien välillä. J7 pysyy ennallaan. | Edetään oletuksella (2026-12-17) |
| A27 | Pitääkö J7:n koskea myös tokenia, joka on mitätöity uloskirjautumisessa tai salasanan vaihdossa? Nyt vanha puhelin, joka yrittää uusia tokenin salasanan vaihdon jälkeen, kirjaisi käyttäjän ulos myös uudesta istunnosta. | Ei: vain jo uusimiseen käytetyn tokenin uudelleenkäyttö mitätöi kaikki. Muu mitätöity token vain hylätään. Muuttaa sääntöä J7 ja kriteeriä H7. | Edetään oletuksella (2026-12-17) |

## Jäljitettävyys

| Sääntö | Kriteerit |
|---|---|
| J3 | A1, A2, H2, H3 |
| J4 | A1, A8, H1, H8 |
| J5 | A5, A6, H4, H5 |
| J6 | A3, A4, A10, H6, H11 |
| J7 | A10, H6, H7, H10, H11 |
| J8 | A7, A9, H7 |
| J9 | H10 |
| K10 | H8, H9 |
