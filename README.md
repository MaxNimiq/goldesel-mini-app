# Goldesel Mini App

Goldesel als Mini App für [Nimiq Pay](https://nimiq.dev/mini-apps): NIM halten, senden, empfangen und staken.
Ein Esel wächst mit dem Stake und spuckt bei jedem Reward Gold.

Stand: Schritt 2 von 4. Die App verbindet sich mit Nimiq Pay im **Mainnet** und im Testnet. Im Mainnet bewegt
jede bestätigte Transaktion echtes Guthaben, also zuerst mit kleinen Beträgen testen. Tausch in USDC und
Steuerrücklage folgen in Schritt 3 und laufen bis dahin nur mit Beispieldaten.

## Auf dem Handy ausprobieren

Voraussetzung: Node.js 22 oder neuer, Nimiq Pay auf dem Handy, Handy und Rechner im selben WLAN.

```bash
npm install
npm run dev
```

1. Das Terminal zeigt eine **Network**-Adresse, zum Beispiel `http://192.168.1.20:5173`. Nicht `localhost`.
2. In Nimiq Pay **Mini Apps** öffnen und die Network-Adresse eingeben.
3. In Goldesel „Mit Nimiq Pay verbinden“ antippen und den Dialog bestätigen.

Ohne echtes Geld geht es im Testnet: in Nimiq Pay den Einstellungen-Knopf 10 Sekunden gedrückt halten,
„Testnet“ wählen und über „Get free NIM“ Test-NIM holen.

Im normalen Browser läuft die App mit Beispieldaten. Oben steht dann „Beispieldaten · nicht in Nimiq Pay“.

## Was zu prüfen ist

Diese Punkte lassen sich nur in Nimiq Pay prüfen. Die automatischen Tests nutzen eine nachgebaute Wallet und Blockchain.

- Guthaben stimmt mit Nimiq Pay überein.
- „Staken“ zeigt nach bis zu einer Minute den Stake statt „Lädt …“. Der Light Client muss dafür das Nimiq-Netz erreichen.
- Die Validator-Liste lädt.
- Staken, Freigeben, Abholen (zwei Schritte) und Validator-Wechsel öffnen jeweils den Dialog von Nimiq Pay.
- Ein Reward erscheint unter „Aktivitäten“ als „Staking-Reward“, und der Esel spuckt Gold.
  Am schnellsten geht das mit einem Validator, der oft auszahlt.

## Befehle

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwicklungsserver, im WLAN erreichbar |
| `npm run build` | Typprüfung und Build der Mini App nach `dist/` |
| `npm run build:prototyp` | Einzelne HTML-Datei nur mit Beispieldaten nach `dist-prototyp/` |
| `npm test` | Regeln, nach denen Transaktionen eingeordnet werden |
| `node test/live.mjs` | Alle Abläufe mit nachgebauter Wallet (vorher `npx vite --port 5199 --strictPort`) |
| `node test/klick.mjs`, `node test/schmal.mjs` | Abläufe und Breiten mit Beispieldaten (vorher `npm run build:prototyp`) |

Die drei Browser-Tests erwarten Chrome unter `/usr/bin/google-chrome`.

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `src/wallet.ts` | Einzige Stelle, über die die Oberfläche Guthaben ändert. Verteilt auf Beispieldaten oder Nimiq Pay. |
| `src/live.ts` | Nimiq Pay: Konten, Guthaben, Transaktionen über `@nimiq/mini-app-sdk`. |
| `src/kette.ts` | Liest Stake, Blockhöhe und Transaktionen mit Nimiqs Light Client `@nimiq/core`. |
| `src/einordnen.ts` | Macht aus Transaktionen Vorgänge und erkennt Rewards. |
| `src/store.ts` | Zustand der App und die Beispieldaten. |
| `src/config.ts` | Validator-API, Seed-Knoten, erlaubte Netze. |
| `src/screens/` | Die Seiten der App. |

## Wie Staking hier abläuft

- **Staken:** Der erste Stake legt mit `sendNewStakerTransaction` einen Staker beim gewählten Validator an (mindestens 100 NIM). Weitere Einzahlungen gehen mit `sendStakeTransaction` an denselben Validator.
- **Freigeben:** `sendSetActiveStakeTransaction` senkt den aktiven Stake. Der Rest wartet bis zum Block `inactiveRelease`.
- **Abholen:** Nach der Wartezeit zwei Schritte, weil Nimiq sie getrennt verlangt: `sendRetireStakeTransaction`, dann `sendRemoveStakeTransaction`.
- **Validator wechseln:** Erst den ganzen Stake freigeben, nach der Wartezeit `sendUpdateStakerTransaction` mit `reactivateAllStake`.
- **Rewards:** Zahlungen von einem Validator aus der Liste oder von dessen Reward-Adresse an die eigene Adresse, und Stake-Einzahlungen eines Validators für den eigenen Staker.

## Annahmen, die in Nimiq Pay zu bestätigen sind

- Der Staker gehört zur Wallet-Adresse (erster Eintrag von `listAccounts()`). Gelesen werden trotzdem alle Adressen.
- Validatoren zahlen von ihrer eigenen Adresse oder ihrer Reward-Adresse aus. Zahlt einer von einer dritten Adresse, erscheint der Reward als „Empfangen“.
- Der Verlauf zeigt nur Zahlungen der aktuellen Adressen. Nimiq Pay ersetzt die HTLC-Adresse etwa wöchentlich, ältere Sendungen fehlen dann.
- Der Jahres-Reward von ca. 10,4 % ist der Richtwert von goldesel.app, noch kein Live-Wert.
