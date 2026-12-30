// Macht aus rohen Blockchain-Transaktionen die Vorgänge, die Goldesel anzeigt, und erkennt Rewards.
// Bewusst ohne Abhängigkeiten, damit sich die Regeln einzeln testen lassen (test/einordnen.test.ts).

/** Eine Transaktion, reduziert auf das, was Goldesel braucht. */
export interface Tx {
  hash: string
  von: string
  vonTyp: string
  an: string
  anTyp: string
  luna: number
  /** Zeitpunkt in Millisekunden */
  zeit: number
  /** Art der Staking-Daten, z. B. "add-stake" */
  daten?: string
  /** Bei "add-stake": für wen gestakt wurde */
  staker?: string
}
export type Art = 'reward' | 'gesendet' | 'empfangen' | 'gestakt' | 'freigegeben'
export interface Eingeordnet { hash: string, zeit: number, art: Art, titel: string, luna: number }

const norm = (a: string) => a.replace(/\s/g, '').toUpperCase()

/**
 * @param meine Eigene Adressen: die Wallet-Adresse und die aktuelle HTLC-Adresse von Nimiq Pay.
 * @param rewardSender Adressen, von denen Validatoren Rewards auszahlen.
 */
export function ordneEin(txs: Tx[], meine: string[], rewardSender: string[]): Eingeordnet[] {
  const ich = new Set(meine.map(norm))
  const zahler = new Set(rewardSender.map(norm))
  const liste: Eingeordnet[] = []
  for (const t of txs) {
    const von = norm(t.von), an = norm(t.an)
    const eintrag = (art: Art, titel: string, luna = t.luna) => liste.push({ hash: t.hash, zeit: t.zeit, art, titel, luna })

    if (t.anTyp === 'staking') {
      if (t.daten === 'add-stake' && zahler.has(von)) eintrag('reward', 'Staking-Reward')
      // Fremde Einzahlung auf einen anderen Staker, die nur wegen des Absenders in der Liste steht.
      else if (t.daten === 'add-stake' && t.staker && !ich.has(norm(t.staker))) continue
      else if (t.daten === 'add-stake' || t.daten === 'create-staker') eintrag('gestakt', 'Gestakt')
      else if (t.daten === 'set-active-stake') eintrag('freigegeben', 'Aktiven Stake geändert', 0)
      else if (t.daten === 'update-staker') eintrag('freigegeben', 'Validator gewechselt', 0)
      else if (t.daten === 'retire-stake') eintrag('freigegeben', 'Zur Auszahlung vorgemerkt', 0)
    }
    else if (t.vonTyp === 'staking') { if (ich.has(an)) eintrag('freigegeben', 'Stake ausgezahlt') }
    // Nimiq Pay verschiebt Guthaben zwischen Wallet-Adresse und HTLC. Das ist keine Zahlung.
    else if (ich.has(von) && (ich.has(an) || t.anTyp === 'htlc')) continue
    else if (ich.has(an) && zahler.has(von)) eintrag('reward', 'Staking-Reward')
    else if (ich.has(an)) eintrag('empfangen', 'Empfangen')
    else if (ich.has(von)) eintrag('gesendet', 'Gesendet', -t.luna)
  }
  return liste.sort((a, b) => b.zeit - a.zeit)
}
