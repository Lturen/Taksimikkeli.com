# AGENTS.md — Taksimikkeli

Ohje koodausagentille (ja ihmiselle). Tämä tiedosto kertoo, miten täällä työskennellään. Se ei toista sääntöjä eikä speksejä, vaan osoittaa niihin. Mitä on tehty ja mitä seuraavaksi: [LOKI.md](LOKI.md).

## Projekti

Taksimikkeli.com: mikkeliläisen taksiyrittäjän verkkosivusto ja sovellus. Julkisella puolella ovat palvelut, ajankohtaiset ilmoitukset, blogi ja kyytitilauslomake. Kirjautuneella puolella ovat vuorokalenteri, blogin kirjoittaminen sekä SuperAdminin käyttäjien, autojen, palveluiden ja ilmoitusten hallinta.

Tekniikka: React + TypeScript (Vite), Node + Express, Prisma, PostgreSQL ja JWT (access- ja refresh-token). Kielet: suomi ja englanti.

## Tila

**Suunnitteluvaihe: vain dokumentaatio, ei koodia.** Projekti tehdään spec-pohjaisesti: ensin dokumentit, sitten testit speksien kriteereistä ja vasta sitten koodi. Malli on kansio [../Pelihuone](../Pelihuone/).

## Lue tässä järjestyksessä

| # | Dokumentti | Sisältö | Tila |
|---|-----------|---------|------|
| 1 | [docs/Tilaus.md](docs/Tilaus.md) | Asiakkaan tilaus sellaisenaan. Ei muokata. | Valmis |
| 2 | [docs/Havainnot.md](docs/Havainnot.md) | Tarkennukset, havainnot ja asiakkaan vastaukset A1–A13. | Valmis |
| 2b | [docs/Nykyinen-sivusto.md](docs/Nykyinen-sivusto.md) | Asiakkaan nykyisen sivuston sisältö (luettu 2026-12-21) ja vastaukset A56–A65. Ei muokata jälkikäteen. | Valmis |
| 3 | [docs/Domain.md](docs/Domain.md) | Käsitteet, luokat ja säännöt (K, J, C, V, M, B, R, P, I) sekä vastaukset A14–A21, A31–A44 ja A55. | Valmis |
| 4 | [docs/specs.md](docs/specs.md) | Speksien hakemisto, riippuvuudet ja vahvistusta odottavat oletukset. | Valmis |
| 5 | docs/specs/001–010 | Käyttäytyminen Given–When–Then-kriteereinä (A = onnistuu, H = hylätään). | Kesken: 001–009 valmiit, 010–011 aloittamatta |
| 6 | docs/arkkitehtuuri.md | Express-backendin kerrokset, React-frontendin rakenne, kiellot ja testit. | Ei aloitettu |
| 7 | docs/rajapinta.md | Reitit, kentät, statuskoodit ja virhekoodit. | Ei aloitettu |
| 8 | docs/asetukset.md | Arvot, jotka eivät ole koodissa (JWT-salaisuudet, DATABASE_URL, rajat). | Ei aloitettu |
| 9 | docs/ui.md | Sivut, navigaatio, kielet ja ulkoasu. | Ei aloitettu |
| 10 | docs/adr/ | Arkkitehtuuripäätökset (ensimmäinen: salasanan tiivistys frontissa ja backendissä, tokenien säilytys selaimessa). | Ei aloitettu |
| 11 | README.md | Projektin yleiskuvaus ja käynnistysohje. | Ei aloitettu |

## Mikä dokumentti voittaa

| Asia | Ratkaisee |
|------|-----------|
| Asiakkaan vastaus | Havainnot.md (A1–A13), Domain.md (A14–A21, A31–A44, A55), speksit (A22–A30, A45–A54, A66–A71) ja Nykyinen-sivusto.md (A56–A65) |
| Sääntö ja sen paikka (kerros) | Domain.md |
| Käyttäytyminen, kriteerit, rajaukset | specs/ |
| Kansiot, kerrokset, kiellot | arkkitehtuuri.md |
| Reitit ja kentät | rajapinta.md |
| Luvut (kestot, rajat) | asetukset.md |

Jos kaksi dokumenttia sanoo eri asian samasta, pysähdy ja kysy.

## Työtapa

- **Yksi tiedosto kerrallaan.** Käyttäjä opettelee samalla spec-pohjaista työtapaa, joten jokainen tiedosto käydään läpi ennen seuraavaa.
- **Kysymykset taulukkoon.** Avoimet kysymykset kirjataan taulukkoon, jossa on sarakkeet `# | Kysymys | Oletus | Vastaus`. Käyttäjä täyttää Vastaus-sarakkeen, ja tyhjä vastaus tarkoittaa, että edetään oletuksella. Numerointi jatkuu juoksevasti (seuraava vapaa numero on A72).
- **Vastaukset viedään dokumentteihin.** Kun vastaus muuttaa domainia, päivitetään Domain.md:n luokat ja säännöt, ja sääntöön merkitään vastauksen tunnus (esim. "A16").
- **Speksin rakenne** noudattaa Pelihuonetta ([../Pelihuone/docs/specs/007-uutiset.md](../Pelihuone/docs/specs/007-uutiset.md)): tavoite, oletukset (O), käyttäjätarinat, A-kriteerit, H-taulukko, ei-tavoitteet ja jäljitettävyys.
- **Kirjaa lokiin.** Jokaisen työrupeaman lopuksi lisätään merkintä [LOKI.md](LOKI.md):hen: mitä tehtiin, mitä päätettiin ja mikä on seuraava askel.

## Pysähtymisen paikat

Pysähdy ja kysy käyttäjältä, jos:

- Domain.md:n sääntöä pitäisi muuttaa tai tarvitaan uusi sääntö;
- kaksi dokumenttia on ristiriidassa;
- tarvitaan uusi npm-paketti tai kansio, jota arkkitehtuuri.md ei mainitse;
- asiakkaan vastaus on epäselvä tai jättää aukon.

## Kielet ja nimet

Tunnisteet koodissa englanniksi Domain.md:n Koodissa-sarakkeen mukaan (esim. `RideOrder`, `ServiceOffering`). Dokumentit, kommentit ja commit-viestit suomeksi.

## Commitit

Älä tee committia tai pushia ilman, että käyttäjä pyytää. Commit-viestissä on speksin numero, kun työ koskee speksiä (esim. `001: kirjautumisen hylkäykset`).
