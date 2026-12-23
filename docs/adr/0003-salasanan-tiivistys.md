# ADR 0003 – Salasanan tiivistys frontissa ja backendissä

Tila: hyväksytty
Päivämäärä: 2026-12-23

## Konteksti

Käyttäjät kirjautuvat sähköpostilla ja salasanalla, jotka tallennetaan tietokantaan ([Tilaus.md](../Tilaus.md), vastaus A1). Projektissa on linjattu, ettei selväkielinen salasana saa päätyä backendiin eikä sen lokeihin. Säännöt ovat [Domain.md](../Domain.md):ssä:

- K3: salasana on 8–128 merkkiä (tarkistetaan frontissa).
- K3b: frontti lähettää salasanan SHA-256-tiivisteenä (64 heksamerkkiä), ja backend hylkää muun muodon.
- K4: backend tiivistää frontilta tulleen arvon vielä bcryptillä ja tallentaa vain sen.

Tämä ADR kirjaa, miksi tiivistys tehdään kahdessa paikassa ja mitä se suojaa ja mitä ei.

## Vaihtoehdot

### A. Vain backend: selväkielinen salasana HTTPS:llä, bcrypt palvelimella
Alan tavallinen ratkaisu. Palvelin näkee salasanan hetken muistissa.

### B. Frontti SHA-256, backend bcrypt
Selain tiivistää salasanan ennen lähetystä, ja backend käsittelee tiivistettä kuin salasanaa: tiivistää sen bcryptillä ja vertaa bcryptillä.

### C. Vain frontti tiivistää, backend tallentaa tiivisteen sellaisenaan
Tiiviste toimisi salasanana: tietokantavuodon jälkeen sen voisi lähettää suoraan kirjautumiseen ("pass-the-hash").

## Päätös

Valitaan **B**. Frontti tiivistää jokaisen salasanakentän selaimen omalla `crypto.subtle.digest("SHA-256")`-funktiolla ennen lähetystä (frontendin kielto 2), ja backend tiivistää tuloksen bcryptillä (kustannus asetuksissa, `BCRYPT_COST`, oletus 12). SuperAdminin luontikomento ja salasanan palautuskomento tekevät saman kahden vaiheen tiivistyksen ([001](../specs/001-kirjautuminen.md) O10).

## Seuraukset

**Hyvät**
- Selväkielinen salasana ei päädy backendiin, sen lokeihin, virheilmoituksiin eikä palvelimen muistiin. Vahingossa lokiin kirjattu pyyntö ei paljasta salasanaa, jota käyttäjä ehkä käyttää muuallakin.
- bcrypt säilyttää suojan tietokantavuodossa: frontin tiivisteellä ei pääse sisään, koska tietokannassa on vain bcrypt-tiiviste (K4). Siksi C hylätään.
- bcrypt huomioi vain 72 ensimmäistä tavua. 64 merkin tiiviste mahtuu siihen, joten myös 128 merkin salasana vaikuttaa kokonaan.
- Backend voi tarkistaa muodon (64 heksamerkkiä, K3b) ja hylätä virheellisen pyynnön (`INVALID_REQUEST`).

**Huonot**
- Salasanan pituus (K3) voidaan tarkistaa vain frontissa, koska backend ei näe salasanaa. Ohi frontin voisi asettaa lyhyen salasanan. Tämä on hyväksytty: vain käyttäjä itse heikentäisi omaa tiliään, ja vain SuperAdmin asettaa toisten salasanat.
- Frontin tiiviste ei korvaa HTTPS:ää. Verkkoliikennettä salakuunteleva saisi tiivisteen ja voisi kirjautua sillä, joten HTTPS on pakollinen tuotannossa ([asetukset.md](../asetukset.md), A82).
- SHA-256 ilman suolaa tuottaa samalle salasanalle saman tiivisteen kaikkialla. Tiivisteestä voi siis arvata yleisen salasanan valmiilla taulukoilla. Tiiviste ei kuitenkaan tallennu minnekään eikä kulje HTTPS:n ulkopuolella, joten hyökkääjällä ei ole sitä, ellei hän pääse palvelimen muistiin.
- Frontin ja komentorivityökalujen on tiivistettävä täsmälleen samalla tavalla (UTF-8, pienet heksamerkit). Ero tarkoittaisi, ettei salasana kelpaa. Tämä katetaan testeillä (arkkitehtuuri.md, salasanatesti).

**Miksi ei A:** se on yleinen ja turvallinen, mutta projektin linjaus on, ettei selväkielinen salasana koskaan kulje backendiin. B maksaa vähän: yksi selaimen sisäänrakennettu funktio ilman pakettia.

**Miksi ei C:** tietokantavuoto antaisi suoraan kirjautumiskelpoiset tunnukset.

## Mitä tämä ei ratkaise

- Kirjautumisen estoa väärien yritysten jälkeen (J2) ja tokenien säilytystä ([ADR 0002](0002-tokenien-sailytys.md)).
- Unohtuneen salasanan palautusta sähköpostilla. Sitä ei ole: SuperAdmin asettaa työntekijälle uuden salasanan (K5), ja SuperAdminin salasana vaihdetaan palvelimen komennolla (K11).
