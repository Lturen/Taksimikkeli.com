# Speksit – Taksimikkeli

Speksit kuvaavat järjestelmän käyttäytymisen Given–When–Then-kriteereinä. Jokaisessa speksissä on tavoite, oletukset, käyttäjätarinat, onnistuvat tilanteet (A), hylkäykset (H), ei-tavoitteet ja jäljitettävyys. Säännöt on kuvattu tiedostossa [Domain.md](Domain.md), ja speksit viittaavat niihin tunnuksilla (K, J, C, V, M, B, R, P, I).

Asiakkaan vastaukset ovat tiedostoissa [Havainnot.md](Havainnot.md) (A1–A13) ja [Domain.md](Domain.md) (A14–A21, A31–A44, A55) sekä spekseissä: [001](specs/001-kirjautuminen.md) (A22–A24), [002](specs/002-tokenit-ja-uloskirjautuminen.md) (A25, A27), [003](specs/003-kayttajien-hallinta.md) (A28–A30), [004](specs/004-autot.md) (A45–A47, A119), [005](specs/005-vuorokalenteri.md) (A48–A49), [006](specs/006-blogi.md) (A50–A51) ja [007](specs/007-palvelut.md) (A52–A54) [008](specs/008-ilmoitukset.md) (A66–A67) [009](specs/009-kyytitilaus.md) (A68–A71) [010](specs/010-julkinen-sivusto-ja-kieli.md) (A72–A75) ja [011](specs/011-muistiinpanot.md) (A76–A78). Asiakkaan nykyisen sivuston perusteella tehdyt vastaukset A56–A65 ovat tiedostossa [Nykyinen-sivusto.md](Nykyinen-sivusto.md). A26 on tämän tiedoston lopussa. Speksi viittaa niihin samoilla tunnuksilla.

Speksit ovat kansiossa [specs/](specs/).

## Speksit

| # | Speksi | Mitä se kuvaa | Pääsäännöt |
|---|--------|---------------|------------|
| 001 | [Kirjautuminen](specs/001-kirjautuminen.md) | Käyttäjä kirjautuu sähköpostilla ja salasanalla; frontti tiivistää salasanan, backend tiivistää uudelleen. SuperAdminit luodaan palvelimen komentoriviltä. | K1, K2, K3, K3b, K4, K7, K10, J1, J2 |
| 002 | [Tokenit ja uloskirjautuminen](specs/002-tokenit-ja-uloskirjautuminen.md) | Access- ja refresh-token, tokenin uusiminen (rotaatio), uudelleenkäytön tunnistus ja uloskirjautuminen. | J3–J9, K10 |
| 003 | [Käyttäjien hallinta](specs/003-kayttajien-hallinta.md) | SuperAdmin lisää, muokkaa ja poistaa työntekijöitä, asettaa salasanan ja vaihtaa oman sähköpostinsa; käyttäjä vaihtaa oman salasanansa. | K1, K5–K9, K11–K13, J2, J9, J10 |
| 004 | [Autot](specs/004-autot.md) | SuperAdmin lisää, muokkaa ja poistaa autoja sekä siirtää auton huoltoon. Kaluston kortissa näkyvät autonumero ja kuva. | C1–C5, C7, C8 |
| 005 | [Vuorokalenteri](specs/005-vuorokalenteri.md) | SuperAdmin merkitsee kuljettajien vuorot autoille; kaikki kirjautuneet näkevät kalenterin. | V1–V10, C4 |
| 006 | [Blogi](specs/006-blogi.md) | Kirjautunut käyttäjä julkaisee postauksen (teksti ja valinnainen kuva); kuka tahansa lukee. | B1–B13 |
| 007 | [Palvelut](specs/007-palvelut.md) | SuperAdmin hallitsee julkisen sivun palveluita kahdella kielellä ja valinnaisella kuvalla. Jokaisella on oma sivu ja navigaatiolinkki. | P1–P8, B2, B7–B9 |
| 008 | [Ilmoitukset](specs/008-ilmoitukset.md) | SuperAdmin julkaisee etusivulle ajankohtaisia ilmoituksia voimassaoloajalla. | I1–I5 |
| 009 | [Kyytitilaus](specs/009-kyytitilaus.md) | Kävijä toivoo kyytiä paikasta toiseen haluamaansa aikaan; SuperAdmin saa sähköpostin ja hyväksyy tai hylkää tilauksen järjestelmässä; päätöksestä lähtee tilaajalle sähköposti; tilaus poistuu kuukauden jälkeen. | R1–R15, C6 |
| 010 | [Julkinen sivusto ja kieli](specs/010-julkinen-sivusto-ja-kieli.md) | Tavallinen verkkosivusto kävijöille: navigaatio ja soittopainike, etusivu (kuljettajan esittely, Usein kysyttyä), kalusto, palvelut (007), blogi (006), evästeruutu ja kielen vaihto suomi/englanti. | `LocalizedText`, B6, C7, P3, P6, P8, I4 |
| 011 | [Muistiinpanot](specs/011-muistiinpanot.md) | Kirjautunut käyttäjä kirjoittaa sisäisen muistiinpanon, jonka voi liittää autoon, vuoroon tai päivään; näkyy vain hallintasivuilla. | M1–M7 |

## Riippuvuudet

- **001 ja 002 ennen kaikkea muuta, mikä vaatii kirjautumisen.** SuperAdminit luodaan komentoriviltä, joten 001 ei tarvitse 003:a.
- **003** vaatii kirjautumisen (001, 002).
- **004 ennen 005:tä ja 009:ää:** vuoro ja kyytitilauksen toivottu auto tarvitsevat auton.
- **005** vaatii käyttäjät (003) ja autot (004).
- **006, 007 ja 008** vaativat kirjautumisen ja kuvien tallennuksen (006 tekee kuvatallennuksen ensin, 007 käyttää samaa).
- **009** vaatii kirjautumisen (001, 002) ja autot (004). Vuoroja (005) se ei tarvitse, koska ilmoitus lähtee SuperAdmineille (R7).
- **011** vaatii autot (004) ja vuorot (005).
- **010** kokoaa julkisen puolen, joten se tulee 006:n, 007:n ja 008:n jälkeen.

Rakennusjärjestys: 001 → 002 → 003 → 004 → 005 → 006 → 007 → 008 → 009 → 010 → 011.

## Oletukset, jotka odottavat asiakkaan vahvistusta

Asiakas ei ole ottanut kantaa näihin arvoihin, vaan ne ovat suunnittelijan oletuksia. Arvot ovat asetuksia ([asetukset.md](asetukset.md)), joten muutos ei vaadi koodimuutosta.

| Speksi | Oletus |
|--------|--------|
| 001 | Salasana 8–128 merkkiä (K3). |
| 002 | Access-token 15 min (J3). Refresh-token 7 päivää (J5). |
| 003 | Nimi 1–100 merkkiä. SuperAdmin kertoo salasanan työntekijälle itse. Käyttäjälista näkyy vain SuperAdminille. |
| 004 | Paikkamäärä 1–8 ja autonumero 1–10 numeroa (C2). |
| 005 | Vuoron enimmäiskesto 24 h (V1). Kalenterihaun enimmäisväli 62 päivää (V7). |
| 006 | Otsikko 1–150 ja sisältö 1–10 000 merkkiä (B1). Kuva enintään 15 MB (B2, vahvistettu A104). Postaus julkaistaan heti ilman ennakkohyväksyntää. Blogissa 10 postausta sivulla. |
| 007 | Otsikko 1–100 ja kuvaus 1–2000 merkkiä (P1). |
| 009 | Enintään 5 kyytitilausta tunnissa samasta IP-osoitteesta (R6). SuperAdminin viesti tilaajalle enintään 1000 merkkiä (R14). Noutoaika 2 h – 3 kk etukäteen (R2) ja kenttien pituudet (009 O1) vahvistettu vastauksilla A68 ja A71. |

## Avoimet kysymykset asiakkaalle

Asiakas on vastannut kysymyksiin A1–A24 ja A31–A78, ja A25–A30 etenevät oletuksella. Avoinna ovat vain yllä olevien oletusarvojen vahvistukset sekä:

- Mikä teksti suostumusruutuun ja tietosuojaselosteeseen tulee (R9)? Selosteen kirjoittaa asiakas; sovellus vain linkittää siihen.

Kirjoita vastaus Vastaus-sarakkeeseen; tyhjä = edetään oletuksella.

| # | Kysymys | Oletus | Vastaus |
|---|---------|--------|---------|
| A26 | Onko julkinen verkkosivusto samaa React-sovellusta kuin kirjautunut puoli? | Kyllä: yksi sovellus, jossa kirjautuneen puolen sivut vaativat kirjautumisen. | Edetään oletuksella (2026-12-17) |
