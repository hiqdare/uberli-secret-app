# uberli Secret

Einmal-Links für Geheimnisse. Frontend und API in einer Next.js-App (App Router), deployt auf Azure App Service.

## Befehle

- `npm run check` vor jedem Commit: ESLint, `tsc --noEmit`, Vitest, `next build`

## Regeln

- Der Server sieht nie Klartext oder Schlüssel: verschlüsselt wird nur im Browser (`src/lib/clientCrypto.ts`), der Schlüssel bleibt im URL-Fragment.
- Das Verschlüsselungsformat (CryptoJS AES mit Passphrase) nicht ändern, sonst funktionieren bestehende Links nicht mehr. Ein neues Format nur mit Versionskennung und Lesepfad für das alte.
- Ein Geheimnis wird vor der Antwort gelöscht (`takeSecret`), damit es auch bei gleichzeitigen Abrufen nur einmal herausgegeben wird.
- Server-Code für Cosmos nur in `src/lib/` und Route Handlers, nie in Client-Komponenten.
- Keine Secrets im Repo; Konfiguration über App Settings, Vorlage in `.env.example`.
