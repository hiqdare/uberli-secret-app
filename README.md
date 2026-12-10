# uberli Secret

Einmal-Links für Geheimnisse: Der Text wird im Browser verschlüsselt, der Server speichert nur den verschlüsselten Wert in Cosmos DB und löscht ihn beim ersten Abruf. Der Schlüssel steht im Link nach dem `#` und erreicht den Server nie.

Frontend und API laufen in einer Next.js-App (vorher getrennt in `uberli-secret-app` und `uberli-secret-api`).

## Stack

Next.js 16 (App Router), React 19, MUI 7, TypeScript 6, Node 24, Azure Cosmos DB. Muster 2 der Architektur-Leitplanken.

## Befehle

```bash
cp .env.example .env.local   # Cosmos-Zugang eintragen
npm ci
npm run dev                  # http://localhost:3000
npm run check                # Lint, Typecheck, Tests, Build wie in der CI
```

## Routen

| Route | Zweck |
| --- | --- |
| `/` | Geheimnis eingeben und Link erzeugen |
| `/<id>#<key>` | Geheimnis einmalig anzeigen |
| `POST /api/secret` | verschlüsselten Wert speichern, optional `ttlSeconds` (min. 60) |
| `GET /api/secret/<id>` | Wert einmalig abrufen und löschen; 60 Abrufe pro Minute und IP |
| `/healthz` | Healthcheck ohne Datenbank |
| `/docs`, `/openapi.json`, `/openapi.yaml` | API-Doku; in Produktion nur mit `DOCS_KEY` (`?key=` oder Header `X-Docs-Key`) |

## Deployment

`deploy.yml` baut das Standalone-Bundle und deployt es auf Azure App Service (Linux, Node 24, Startbefehl `node server.js`). Voraussetzungen:

- Repository-Variable `AZURE_WEBAPP_NAME` (ohne sie wird der Deploy übersprungen), optional `APP_URL` für den Smoke-Test
- Secrets `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` mit einer Federated Credential für dieses Repository
- App Settings: die Cosmos-Variablen aus `.env.example`, `DOCS_KEY`, `SCM_DO_BUILD_DURING_DEPLOYMENT=false`
