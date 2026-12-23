# ADR 0001 – Julkiset sivut piirretään palvelimella

Tila: hyväksytty
Päivämäärä: 2026-12-23

## Konteksti

Taksimikkeli.com on paikallisen taksiyrityksen sivusto, ja suurin osa asiakkaista löytää sen hakukoneesta ("taksi Mikkeli", "Kela-taksi Mikkeli"). Asiakas linjasi: "Mennään hakukoneoptimointi edellä" (vastaus A79, [arkkitehtuuri.md](../arkkitehtuuri.md)).

Tilauksen tekniikka on React + TypeScript (Vite) ja Node + Express ([Tilaus.md](../Tilaus.md)). Tavallinen Vite-sovellus piirtää sivun selaimessa: palvelin lähettää tyhjän HTML-rungon ja JavaScriptin, joka hakee sisällön API:sta. Google osaa ajaa JavaScriptiä, mutta hitaammin ja epävarmemmin, ja somepalvelut (Facebook, WhatsApp) eivät aja sitä lainkaan, joten jaetun linkin esikatselu jää tyhjäksi.

Sivustolla on kahdenlaisia sivuja:

- **Julkiset sivut** (etusivu, palvelut, blogi, kyytitilaus, tietosuoja) suomeksi ja englanniksi. Niiden pitää näkyä hakukoneille ja somejaossa.
- **Hallinta** (kalenteri, muistiinpanot, käyttäjät jne.), joka on vain kirjautuneille. Hakukone ei saa nähdä sitä.

## Vaihtoehdot

### A. Selaimessa piirto, ja Express lisää sivukohtaiset otsikkotiedot
Express hakee sivun otsikon, kuvauksen ja kuvan API:sta ja kirjoittaa ne HTML-runkoon. Sisältö piirtyy edelleen selaimessa.

### B. React Routerin framework-tila palvelinpiirrolla
React Router (Viten päällä) piirtää jokaisen sivun palvelimella valmiiksi HTML:ksi reitin `loader`-funktion hakemalla datalla, ja sivu jatkaa selaimessa tavallisena React-sovelluksena. Sama koodi toimii molemmissa.

### C. Next.js
Kehys, joka tekee palvelinpiirron valmiiksi.

## Päätös

Valitaan **B**. Julkiset sivut piirretään palvelimella (`loader`), hallintasivut selaimessa (`clientLoader`) ja suljetaan hakukoneilta (`noindex`, `robots.txt`). Toteutus: [arkkitehtuuri.md](../arkkitehtuuri.md), osiot Frontend ja Hakukonenäkyvyys.

## Seuraukset

**Hyvät**
- Hakukone ja somepalvelu saavat valmiin HTML:n: sisältö, yksi H1, otsikko, kuvaus, `canonical`, kieliversiot (`hreflang`) ja `og:image` (P6, P8, 010 O9).
- Sivu näkyy kävijälle nopeasti myös hitaalla puhelinyhteydellä, koska sisältö ei odota JavaScriptiä.
- Tilauksen tekniikka säilyy: Vite, React ja TypeScript. React Router on Reactin yleisin reitityskirjasto, joten reititys olisi tarvittu joka tapauksessa.
- Kieli on osoitteessa (`/en`), joten palvelin piirtää oikean kielen ilman selaimen asetuksia (010 O4, O5).

**Huonot**
- Tuotannossa on kaksi Node-prosessia: API ja frontendin palvelinpiirto ([arkkitehtuuri.md](../arkkitehtuuri.md), A82).
- Palvelimella ajettava koodi ei saa käyttää selaimen olioita (`window`, `localStorage`) suoraan. Selaimen asiat (evästeruutu, tilastot, istunto) tehdään `useEffect`issä tai `clientLoader`issa (arkkitehtuuri.md, Suunta).
- Julkisen sivun data on haettava `loader`issa eikä `useEffect`issä (frontendin kielto 4). Tämä on kurinalaisuutta, jota tavallinen React-sovellus ei vaadi.
- Testeihin tulee palvelinpiirtotestit, jotka tarkistavat HTML:n (arkkitehtuuri.md, Frontendin testit).

**Miksi ei A:** otsikkotiedot riittävät somejaon esikatseluun, mutta sivun sisältö (palveluiden tekstit, blogi) jää JavaScriptin varaan. Hakukoneoptimointi edellä -linjauksella tämä on liian heikko. A olisi ollut yksinkertaisin, ja se oli luonnoksen alkuperäinen oletus.

**Miksi ei C:** Next.js korvaisi Viten ja osin Expressin, eli muuttaisi tilauksen tekniikkaa. B antaa saman hyödyn ilman vaihtoa.

## Mitä tämä ei ratkaise

- Hallintasivujen tokenien käsittelyä palvelimella: hallinta piirretään selaimessa, koska access-token on vain selaimen muistissa ([ADR 0002](0002-tokenien-sailytys.md)).
- Välimuistitusta (nginx tai CDN). Sivuja on vähän ja kävijöitä kohtuullisesti, joten jokainen pyyntö piirretään. Asiaan palataan, jos palvelin hidastuu.
- Sisällön laatua hakukoneille (tekstit, avainsanat). Se on kiinteiden tekstien ja SuperAdminin kirjoittamien sisältöjen asia ([ui.md](../ui.md)).
