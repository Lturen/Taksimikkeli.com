# 001 – Kirjautuminen

Lähteet: [Tilaus.md](../Tilaus.md), [Havainnot.md](../Havainnot.md), [Domain.md](../Domain.md). Tokenien käyttö ja uusiminen: [002](002-tokenit-ja-uloskirjautuminen.md).

Tilaus: "Yrittäjä toivoo että voi kirjautua web-sovellukseen käyttäjätunnuksella sekä salasanalla, nämä tallennetaan tietokantaan."

Merkinnät: tässä tiedostossa pelkkä A1, A2… on hyväksymiskriteeri. Asiakkaan vastaukseen viitataan muodossa "vastaus A1".

## Tavoite

SuperAdmin ja työntekijä (rooli Admin) kirjautuvat sovellukseen sähköpostilla ja salasanalla. Selväkielinen salasana ei päädy backendiin, tietokantaan eikä lokeihin. SuperAdminit luodaan palvelimen komentoriviltä.

## Oletukset

| # | Oletus | Tila |
|---|---|---|
| O1 | Käyttäjätunnus on sähköposti. | Vahvistettu (vastaus A1) |
| O2 | Salasanaa ei tarvitse vaihtaa ensimmäisellä kirjautumisella. | Vahvistettu (vastaus A5) |
| O3 | Viisi peräkkäistä epäonnistunutta yritystä estää sähköpostin 15 minuutiksi viidennestä yrityksestä laskien (J2). Estonaikaiset yritykset eivät pidennä estoa. | Vahvistettu (vastaus A22) |
| O4 | Onnistunut kirjautuminen nollaa epäonnistuneiden yritysten laskurin. Myös eston päättyminen nollaa sen. | Päätetty |
| O5 | Esto koskee myös sähköpostia, jota järjestelmässä ei ole. Muuten esto paljastaisi, mitkä sähköpostit ovat käytössä (J1). | Päätetty |
| O6 | Salasanan pituus (K3) tarkistetaan, kun salasana asetetaan. Kirjautumislomake tarkistaa vain, että kentät on täytetty. | Päätetty |
| O7 | Salasanaa ei muuteta ennen tiivistämistä: välilyönnit ja isot kirjaimet ovat merkitseviä. Sähköpostin alusta ja lopusta poistetaan välilyönnit. | Päätetty |
| O8 | SuperAdmin luodaan komennolla, joka ajetaan palvelimella. Yksi ajo luo yhden SuperAdminin, ja käyttöönotossa se ajetaan kahdesti. | Vahvistettu (vastaus A31) |
| O10 | Komento kysyy nimen, sähköpostin ja salasanan. Salasana ei näy ruudulla eikä sitä anneta komennon parametrina, jottei se jää komentohistoriaan. Komento tiivistää salasanan kuten frontti ja backend yhdessä (SHA-256, sitten bcrypt). | Päätetty |
| O11 | Komento ei rajoita SuperAdminien määrää kahteen. | Päätetty |
| O9 | Esto lasketaan palvelimen kellosta. | Päätetty |

## Käyttäjätarinat

- SuperAdminina haluan kirjautua heti käyttöönoton jälkeen, jotta voin lisätä työntekijät.
- Työntekijänä haluan kirjautua sähköpostilla ja salasanalla, jotta näen vuoroni.
- Yrittäjänä haluan, ettei salasanoja voi arvailla eikä lukea tietokannasta.

## Hyväksymiskriteerit

### Onnistuneet tilanteet

**A1. Työntekijä kirjautuu**
- Given työntekijä `matti@taksimikkeli.com` on olemassa salasanalla "Taksi-2026"
- When hän kirjautuu näillä tunnuksilla
- Then kirjautuminen onnistuu, ja hän saa access-tokenin ja refresh-tokenin (002)

**A2. SuperAdmin kirjautuu**
- Given SuperAdmin on luotu komentoriviltä
- When hän kirjautuu komennolle annetuilla tunnuksilla
- Then kirjautuminen onnistuu, ja hänen roolinsa on SuperAdmin (K7)

**A3. Sähköpostin kirjainkoolla ei ole väliä**
- Given työntekijä `matti@taksimikkeli.com` on olemassa
- When hän kirjautuu sähköpostilla ` Matti@Taksimikkeli.com ` ja oikealla salasanalla
- Then kirjautuminen onnistuu (K2, O7)

**A4. Ensimmäinen kirjautuminen**
- Given SuperAdmin on juuri lisännyt työntekijän
- When työntekijä kirjautuu ensimmäisen kerran
- Then hän pääsee suoraan sovellukseen, eikä salasanan vaihtoa vaadita (O2)

**A5. Salasana lähtee tiivisteenä**
- Given käyttäjä on täyttänyt kirjautumislomakkeen
- When lomake lähetetään
- Then pyynnössä on salasanan SHA-256-tiiviste (64 heksamerkkiä) eikä selväkielistä salasanaa (K3b)

**A6. Tietokannassa on vain bcrypt-tiiviste**
- Given SuperAdmin on luotu komentoriviltä
- When hänen rivinsä luetaan tietokannasta
- Then salasanasta on tallessa vain bcrypt-tiiviste, ei selväkielistä salasanaa eikä SHA-256-tiivistettä (K4)

**A7. Neljä virhettä ei estä**
- Given sähköpostilla on 4 peräkkäistä epäonnistunutta yritystä
- When käyttäjä kirjautuu oikealla salasanalla
- Then kirjautuminen onnistuu ja laskuri nollautuu (J2, O4)

**A8. Esto päättyy**
- Given sähköposti estettiin kello 10:00
- When käyttäjä kirjautuu oikealla salasanalla kello 10:15
- Then kirjautuminen onnistuu (J2)

**A9. Esto koskee vain yhtä sähköpostia**
- Given `matti@taksimikkeli.com` on estetty
- When `liisa@taksimikkeli.com` kirjautuu oikealla salasanalla
- Then kirjautuminen onnistuu (J2)

**A10. Toinen SuperAdmin**
- Given yksi SuperAdmin on jo olemassa
- When komento ajetaan uudelleen toisella sähköpostilla
- Then toinen SuperAdmin luodaan, ja ensimmäisen tiedot ja salasana pysyvät ennallaan (K7, O8)

**A11. Komennon salasanan raja-arvot**
- Given sähköposti ei ole käytössä
- When komento ajetaan salasanalla, jossa on 8 tai 128 merkkiä
- Then SuperAdmin luodaan (K3)

### Hylkäykset

Hylätty kirjautuminen ei anna tokeneita. "Yleinen virhe" on aina sama teksti: "Sähköposti tai salasana on väärin."

| # | Given | When | Then | Sääntö |
|---|---|---|---|---|
| H1 | Käyttäjä on olemassa | väärä salasana | hylätään: yleinen virhe | J1 |
| H2 | Sähköpostia ei ole järjestelmässä | kirjaudutaan sillä | hylätään: yleinen virhe, sama vastaus kuin H1:ssä | J1 |
| H3 | Käyttäjä on poistettu | hän kirjautuu oikealla salasanalla | hylätään: yleinen virhe | K10, J1 |
| H4 | – | sähköposti tai salasana puuttuu | hylätään: kenttä on pakollinen | O6 |
| H5 | – | sähköposti on `matti@` | hylätään: sähköpostin muoto on virheellinen | K2 |
| H6 | Pyyntö tehdään ohi frontin | salasanakentässä on selväkielinen "Taksi-2026" | hylätään: virheellinen pyyntö, eikä arvoa kirjoiteta lokiin | K3b |
| H7 | Pyyntö tehdään ohi frontin | salasanakentässä on 64 merkkiä, joista yksi on `g` | hylätään: virheellinen pyyntö | K3b |
| H8 | Sähköpostilla on 5 peräkkäistä epäonnistunutta yritystä kello 10:00 | kirjaudutaan oikealla salasanalla kello 10:14 | hylätään: liian monta yritystä, yritä myöhemmin uudelleen | J2 |
| H9 | Sähköpostia ei ole järjestelmässä, ja sillä on 5 epäonnistunutta yritystä | yritetään kuudennen kerran | hylätään samalla virheellä kuin H8 | J1, J2, O5 |
| H10 | Tietokannan bcrypt-tiiviste on vuotanut | se lähetetään salasanana | hylätään | K3b, K4 |
| H11 | – | komento ajetaan ilman nimeä, sähköpostia tai salasanaa | komento pysähtyy virheeseen, eikä käyttäjää luoda | K7, O10 |
| H12 | – | komento ajetaan salasanalla, jossa on 7 tai 129 merkkiä | komento pysähtyy virheeseen, eikä käyttäjää luoda | K3 |
| H13 | Sähköposti on jo käytössä, myös poistetulla käyttäjällä | komento ajetaan samalla sähköpostilla | komento pysähtyy virheeseen: sähköposti on jo käytössä. Olemassa olevan käyttäjän rooli ja salasana eivät muutu | K1, K7 |
| H14 | – | komento ajetaan sähköpostilla `matti@` | komento pysähtyy virheeseen: sähköpostin muoto on virheellinen | K2 |

Virheellinen pyyntö (H4–H7) ei kasvata epäonnistuneiden yritysten laskuria, koska salasanaa ei ole verrattu.

## Ei-tavoitteet

Tämä speksi ei kata seuraavia:

- Tokenien sisältö, voimassaolo, uusiminen ja uloskirjautuminen ([002](002-tokenit-ja-uloskirjautuminen.md)).
- Työntekijöiden lisääminen ja poistaminen sekä salasanan vaihto ([003](003-kayttajien-hallinta.md)).
- Itserekisteröityminen. Työntekijät lisää SuperAdmin.
- SuperAdminin unohtuneen salasanan vaihto komentoriviltä ([003](003-kayttajien-hallinta.md), K11).
- "Unohdin salasanani" -toiminto. SuperAdmin asettaa työntekijälle uuden salasanan (vastaus A13).
- Kaksivaiheinen tunnistautuminen ja kirjautuminen Googlella tai muulla palvelulla.
- Reitit, kentät ja statuskoodit (rajapinta.md) sekä lomakkeen ulkoasu (ui.md).

## Kysymykset ja vastaukset

Kaikkiin on vastattu 2026-12-17.

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A22 | Sopiiko, että viiden väärän yrityksen jälkeen sähköpostilla ei pääse sisään 15 minuuttiin, vaikka salasana olisi oikein? | Kyllä. | Kyllä, 15 min |
| A23 | Poistuuko esto heti, kun SuperAdmin asettaa kuljettajalle uuden salasanan? | Kyllä, jotta kuljettaja pääsee töihin odottamatta. Kirjataan speksiin 003. | Kyllä, heti (sääntö J10) |
| A24 | Mitä tapahtuu, jos SuperAdmin unohtaa oman salasanansa? Kukaan muu ei voi asettaa sitä sovelluksessa. | Ylläpitäjä vaihtaa sen palvelimella erillisellä skriptillä. | Skripti palvelimella (sääntö K11) |

## Jäljitettävyys

| Sääntö | Kriteerit |
|---|---|
| K1 | H13 |
| K2 | A3, H5, H14 |
| K3 | A11, H12 |
| K3b | A5, H6, H7, H10 |
| K4 | A6, H10 |
| K7 | A2, A10, H11, H13 |
| K10 | H3 |
| J1 | H1, H2, H3, H9 |
| J2 | A7, A8, A9, H8, H9 |
