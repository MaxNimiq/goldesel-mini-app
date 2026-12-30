// Liest den Stand aus der Nimiq-Blockchain: Stake, Blockhöhe und Transaktionen.
// Die Schnittstelle von Nimiq Pay kann staken, aber den Stake nicht auslesen. Deshalb läuft hier
// zusätzlich Nimiqs Light Client (@nimiq/core, WebAssembly) direkt in der App. Er liest nur und kennt keine Schlüssel.
import * as Nimiq from '@nimiq/core'
import { type Netz, TESTNET_SEEDS } from './config'
import type { Tx } from './einordnen'

export interface Stand {
  hoehe: number
  /** Adresse, unter der der Stake gefunden wurde */
  stakerAdresse: string
  staker: { aktiv: number, inaktiv: number, freiAbBlock: number | null, vorgemerkt: number, validator: string } | null
  txs: Tx[]
  /** Adressen, an die die bekannten Validatoren ihre Block-Rewards bekommen */
  rewardAdressen: string[]
}

let client: Promise<Nimiq.Client> | null = null

const frist = <T>(p: Promise<T>, ms: number, was: string) => Promise.race([p, new Promise<never>((_, nein) => setTimeout(() => nein(new Error(`Zeitüberschreitung: ${was}`)), ms))])

function verbinde(netz: Netz): Promise<Nimiq.Client> {
  client ??= (async () => {
    const config = new Nimiq.ClientConfiguration()
    if (netz === 'testnet') { config.network('testalbatross'); config.seedNodes(TESTNET_SEEDS) }
    config.logLevel('warn')
    const c = await Nimiq.Client.create(config.build())
    await frist(c.waitForConsensusEstablished(), 60_000, 'Verbindung zur Blockchain')
    return c
  })()
  client.catch(() => { client = null }) // Beim nächsten Versuch neu verbinden.
  return client
}

/** Zeitstempel kommen in Millisekunden. Sekunden werden zur Sicherheit erkannt und umgerechnet. */
const ms = (t?: number) => !t ? Date.now() : t < 1e11 ? t * 1000 : t

function vereinfache(t: Nimiq.PlainTransactionDetails): Tx {
  const d = t.data as { type?: string, staker?: string } | undefined
  return { hash: t.transactionHash, von: t.sender, vonTyp: t.senderType, an: t.recipient, anTyp: t.recipientType, luna: t.value, zeit: ms(t.timestamp), daten: d?.type, staker: d?.staker }
}

/**
 * @param adressen Die Adressen aus Nimiq Pay, Wallet-Adresse zuerst.
 * @param validatoren Adressen der Validatoren aus der Liste, um ihre Auszahl-Adressen zu finden.
 */
export async function lies(netz: Netz, adressen: string[], validatoren: string[]): Promise<Stand> {
  const c = await verbinde(netz)
  const [hoehe, staker, auszahler, ...verlauf] = await frist(Promise.all([
    c.getHeadHeight(),
    c.getStakers(adressen),
    validatoren.length ? c.getValidators(validatoren).catch(() => []) : [],
    // Eine Adresse ohne Transaktionen ist kein Fehler.
    ...adressen.map(a => c.getTransactionsByAddress(a, null, null, null, 200).catch(() => [])),
  ]), 45_000, 'Stand der Blockchain')

  const i = Math.max(0, staker.findIndex(Boolean))
  const st = staker[i]
  const txs = new Map<string, Tx>()
  for (const t of verlauf.flat()) if (t.state === 'included' || t.state === 'confirmed') txs.set(t.transactionHash, vereinfache(t))
  return {
    hoehe,
    stakerAdresse: adressen[i],
    staker: st ? { aktiv: st.balance, inaktiv: st.inactiveBalance, freiAbBlock: st.inactiveRelease ?? null, vorgemerkt: st.retiredBalance, validator: st.delegation ?? '' } : null,
    txs: [...txs.values()],
    rewardAdressen: auszahler.flatMap(v => v ? [v.rewardAddress] : []),
  }
}
