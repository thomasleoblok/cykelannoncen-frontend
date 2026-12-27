# Cykelannoncen – frontend

Frontend til Cykelannoncen, en Angular-applikation til køb og salg af cykler.

## Teknologier

- Angular 21 og TypeScript
- Angular Material
- SCSS
- Capacitor til mobilplatforme

## Krav

- Node.js og npm
- Cykelannoncen API'et, hvis du vil bruge funktioner, der henter eller gemmer data

## Kom i gang

1. Klon repository'et, og gå ind i projektmappen.
2. Installer afhængigheder:

	```bash
	npm ci
	```

3. Start udviklingsserveren:

	```bash
	npm start
	```

4. Åbn [http://localhost:4200](http://localhost:4200).

Udviklingsmiljøet forventer API'et på `http://localhost:5020`. Angular CLI's proxy findes i `proxy.conf.json`. Start API'et separat, hvis du skal teste login, annoncer, chat eller andre API-funktioner.

## Kommandoer

| Kommando | Formål |
| --- | --- |
| `npm start` | Starter Angular-udviklingsserveren med live reload. |
| `npm run build` | Bygger produktionsversionen i `dist/cykelannoncen-frontend/`. |
| `npm test` | Kører unit tests med Karma. |
| `npm run watch` | Genbygger udviklingsversionen, når filer ændres. |


## Projektstruktur

- `src/app/components/` – Angular-komponenter og brugerflade
- `src/app/services/` – API- og applikationstjenester
- `src/app/models/` – TypeScript-modeller
- `src/environments/` – Konfiguration for udvikling og produktion
- `public/` – Statiske filer, der kopieres med i bygget


