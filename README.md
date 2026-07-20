# 🍼 BabyBett

En enkel, offentlig gjettebok der venner og familie kan gjette på detaljer om
babyer som er på vei: kjønn, fødselsdato, klokkeslett, vekt, lengde,
bonusgjetninger og en kommentar.

På forsiden (`index.html`) velger du hvilken baby du vil bette på – **Ingrid**
eller **Rebecca** – og tas videre til `bett.html?baby=...` med et skjema og en
egen gjettebok for den babyen:

- **Ingrid** – kjønnet er ikke avslørt ennå, så du gjetter kjønn selv.
- **Rebecca** – det blir jente 💖, så kjønnsfeltet er skjult.

Vil du legge til, endre eller fjerne babyer? Rediger `BABIES`-objektet øverst i
[`app.js`](./app.js) (og eventuelt kortene i `index.html`).

Ingen innlogging, ingen konto, ingen passord. Du skriver bare inn navnet ditt
og sender inn bettet ditt. Alle bett vises i sanntid, er offentlige, og kan
slettes av hvem som helst.

Lagringen bruker **Firebase Firestore** – samme løsning som «Del din glede»-veggen
på bryllupssiden.

---

## ⚠️ Viktig: Denne løsningen er bevisst usikker

Denne siden er laget for å være **så enkel som mulig**, og det har en pris:

- **Hvem som helst kan lese alle bett.**
- **Hvem som helst kan opprette bett** – også i andres navn.
- **Hvem som helst kan slette hvilket som helst bett**, også bett som er lagt
  inn av andre. Herman kan slette Margit Irene sitt bett, og Margit Irene kan
  slette Herman sitt bett.

Det finnes **ingen** innlogging, passord, e-postadresse, administratorrettigheter
eller kontroll av hvem som opprettet et bett. Dette er et **bevisst valg**.

Firestore-sikkerhetsreglene (se under) gir alle full tilgang til `babybett`-
collectionen. Med andre ord: **reglene beskytter ikke innholdet her.** Alle med
adressen til siden kan gjøre alt.

**Ikke lagre sensitiv eller privat informasjon i denne appen.** Navn og
gjetninger blir offentlig tilgjengelige, og alt kan slettes av hvem som helst.

---

## Kom i gang

Firebase-prosjektet er allerede satt opp i [`config.js`](./config.js) – det
peker på det samme prosjektet som bryllupssiden (`bryllup-herman-og-ingrid`),
men bruker en egen collection kalt **`babybett`**, så det blandes ikke med noe
annet.

### 1. Legg inn sikkerhetsregler i Firestore
Gå til **Firebase Console → Firestore Database → Rules** og sørg for at
`babybett`-collectionen er åpen for alle. F.eks.:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Full offentlig tilgang til bett – hvem som helst kan lese,
    // opprette og slette. Bevisst usikkert (se README).
    match /babybett/{document} {
      allow read, create, delete: if true;
    }

    // ... eventuelle andre regler (f.eks. bryllupsveggen) beholdes her ...
  }
}
```

> Har du allerede regler for andre collections (som `glederseg`), legg til
> `match /babybett/...`-blokken uten å fjerne de eksisterende.

### 2. Åpne siden
Åpne `index.html` i en nettleser. For lokal testing bør du kjøre en enkel
webserver (ES-moduler lastes ikke fra `file://`):

```bash
python -m http.server 8000
```

og gå til `http://localhost:8000`.

### 3. Publisér (valgfritt)
Siden er helt statisk (HTML/CSS/JS) og kan legges rett på f.eks. GitHub Pages,
Netlify, Vercel eller Cloudflare Pages. Ingen byggesteg kreves.

### Vil du bruke et eget Firebase-prosjekt?
Bytt ut `firebaseConfig` i [`config.js`](./config.js) med din egen config fra
**Firebase Console → Project settings → "Your apps"**, og opprett en Firestore-
database. `collectionName` kan settes til hva du vil.

---

## Filer

| Fil          | Innhold                                                    |
| ------------ | ---------------------------------------------------------- |
| `index.html` | Skjema, personverntekst og gjettebok                       |
| `styles.css` | Utseende                                                   |
| `app.js`     | Logikk: sende inn, vise (sanntid) og slette bett i Firestore |
| `config.js`  | Firebase-konfigurasjon + navn på collection                |

---

## Personvern

Før innsending vises denne teksten, og avkryssing er obligatorisk:

> Navnet ditt og alle gjetningene dine blir offentlig synlige for alle som
> besøker siden. Alle besøkende kan også slette bettet ditt. Ikke skriv inn
> informasjon du ikke ønsker å dele offentlig.
>
> ☑ Jeg forstår at navnet og gjetningene mine blir offentlig tilgjengelige.

Man kan ikke sende inn et bett uten å krysse av.

---

## Datamodell (Firestore-collection `babybett`)

Hvert bett er ett dokument med følgende felter:

| Felt          | Type                | Beskrivelse                    |
| ------------- | ------------------- | ------------------------------ |
| `baby`        | string              | Hvilken baby bettet gjelder (`ingrid` / `rebecca`) |
| `navn`        | string              | Navnet brukeren skrev inn      |
| `gjettetNavn` | string / null       | Hvem brukeren har gjettet på   |
| `kjonn`       | string / null       | `Jente` eller `Gutt`           |
| `fodselsdato` | string / null       | Gjettet fødselsdato (`YYYY-MM-DD`) |
| `klokkeslett` | string / null       | Gjettet klokkeslett (`HH:MM`)  |
| `vekt`        | number / null       | Gjettet vekt i gram            |
| `lengde`      | number / null       | Gjettet lengde i cm            |
| `bonus`       | string / null       | Eventuelle bonusgjetninger     |
| `kommentar`   | string / null       | Eventuell kommentar            |
| `opprettet`   | timestamp           | Når bettet ble sendt inn (server-tid) |
