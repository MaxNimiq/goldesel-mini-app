// Goldesel in Nimiq Pay: echte Konten, Guthaben und Transaktionen.
// Jede Zahlung und jeder Staking-Schritt geht über die Schnittstelle von Nimiq Pay (@nimiq/mini-app-sdk).
// Der Nutzer bestätigt dort in einem eigenen Dialog. Schlüssel sieht Goldesel nie.
import { getHostNetwork, init } from '@nimiq/mini-app-sdk'
import { ERLAUBTE_NETZE, LUNA, type Netz, VALIDATOREN_API } from './config'
import { ordneEin } from './einordnen'
import { KURS_NIM, type Reward, type Validator, type Vorgang, leeren, neueNr, s } from './store'
import { melde, ui } from './ui'

type Provider = Awaited<ReturnType<typeof init>>
let nimiq: Provider | null = null
let konten: string[] = []
/** Stake in Luna, so genau wie die Blockchain ihn führt. */
const stake = { aktiv: 0, inaktiv: 0, vorgemerkt: 0 }
let uhr = 0

const nim = (luna: number) => luna / LUNA
const luna = (n: number) => Math.round(n * LUNA)
const merke = (k: string, v?: string) => { try { if (v === undefined) return localStorage.getItem(k) ?? ''; v ? localStorage.setItem(k, v) : localStorage.removeItem(k) } catch { /* ohne Speicher geht es auch */ } return '' }

/** Läuft die Seite in Nimiq Pay? Nimiq Pay setzt diese Objekte, bevor die Seite startet. */
export const inNimiqPay = () => 'nimiq' in window || 'nimiqPay' in window

/** Holt die Schnittstelle von Nimiq Pay. Öffnet noch keinen Dialog. */
export async function starte() {
  const netz: Netz = getHostNetwork() ?? 'mainnet'
  leeren(netz)
  if (!ERLAUBTE_NETZE.includes(netz)) return
  nimiq = await init({ timeout: 10_000 })
}

/** Fragt nach den Konten. Nimiq Pay zeigt dazu einen Dialog, deshalb nur nach einem Tipp des Nutzers. */
export async function verbinde() {
  if (!nimiq) throw new Error('Nimiq Pay ist nicht erreichbar.')
  setzeKonten(await nimiq.listAccounts() as string[])
  nimiq.on('accountsChanged', (neu: string[]) => { setzeKonten(neu); void lade() })
  s.wechselZiel = merke('goldesel-wechselziel')
  s.verbunden = true
  void ladeValidatoren()
  await lade()
  clearInterval(uhr)
  uhr = window.setInterval(() => { if (!document.hidden) void lade() }, 30_000)
}
function setzeKonten(neu: string[]) { konten = neu; s.adresse = neu[0] ?? '' }

/** Die API beschreibt den Auszahlungstakt auf Englisch, z. B. "Every 3 hours". */
function takt(text?: string) {
  const m = text?.match(/^every (\d+ )?(minute|hour|day|week)s?$/i)
  if (!m) return text || undefined
  const [einzahl, mehrzahl] = { minute: ['jede Minute', 'Minuten'], hour: ['jede Stunde', 'Stunden'], day: ['jeden Tag', 'Tage'], week: ['jede Woche', 'Wochen'] }[m[2].toLowerCase()]!
  return m[1] && m[1].trim() !== '1' ? `alle ${m[1]}${mehrzahl}` : einzahl
}

async function ladeValidatoren() {
  try {
    const antwort = await fetch(VALIDATOREN_API[s.netz as Netz])
    if (!antwort.ok) throw new Error(String(antwort.status))
    const liste = await antwort.json() as { address: string, name?: string, fee?: number | null, payoutType?: string, payoutSchedule?: string, logo?: string, score?: { total?: number | null } | null }[]
    s.validatoren = liste.map((v): Validator => ({ id: v.address, name: v.name || 'Validator ohne Namen', gebuehr: v.fee ?? null, auszahlung: v.payoutType === 'direct' ? 'direkt' : 'stake', vertrauen: v.score?.total ?? null, takt: takt(v.payoutSchedule), logo: v.logo?.startsWith('data:image/') ? v.logo : undefined }))
    s.validatorenFehler = false
  }
  catch { s.validatorenFehler = true }
}

/** Liest Guthaben, Stake und Verlauf neu. */
export async function lade() {
  if (!nimiq || !konten.length) return
  const [wallet, htlc] = konten
  // Nutzbares Guthaben liegt bei Nimiq Pay im HTLC. Auf der Wallet-Adresse steht nur, was gerade ankommt.
  try {
    const [frei, unterwegs] = await Promise.all([htlc ? nimiq.getBalance(htlc) as Promise<number> : 0, nimiq.getBalance(wallet) as Promise<number>])
    s.frei = nim(frei); s.unterwegs = nim(unterwegs)
  }
  catch { /* Der alte Wert bleibt stehen, der nächste Lauf versucht es wieder. */ }

  try {
    const { lies } = await import('./kette')
    if (!s.validatoren.length && !s.validatorenFehler) await ladeValidatoren()
    const stand = await lies(s.netz as Netz, konten, s.validatoren.map(v => v.id))
    const st = stand.staker
    Object.assign(stake, { aktiv: st?.aktiv ?? 0, inaktiv: st?.inaktiv ?? 0, vorgemerkt: st?.vorgemerkt ?? 0 })
    const wartet = !!st && st.freiAbBlock !== null && st.freiAbBlock > stand.hoehe
    s.hatStaker = !!st
    s.gestakt = nim(stake.aktiv)
    s.inFreigabe = wartet ? nim(stake.inaktiv) : 0
    s.freigegeben = wartet ? 0 : nim(stake.inaktiv)
    s.vorgemerkt = nim(stake.vorgemerkt)
    // Ein Block dauert etwa eine Sekunde.
    s.freiAb = wartet ? new Date(Date.now() + (st!.freiAbBlock! - stand.hoehe) * 1000) : null
    if (st?.validator) s.validator = st.validator

    const liste = ordneEin(stand.txs, konten, [...s.validatoren.map(v => v.id), ...stand.rewardAdressen])
    s.vorgaenge = liste.map((e): Vorgang => ({ id: neueNr(), datum: new Date(e.zeit), art: e.art, titel: e.titel, nim: nim(e.luna), eur: nim(e.luna) * KURS_NIM }))
    s.rewards = liste.filter(e => e.art === 'reward').map((e): Reward => ({ id: neueNr(), hash: e.hash, datum: new Date(e.zeit), nim: nim(e.luna), eur: nim(e.luna) * KURS_NIM, steuer: nim(e.luna) * KURS_NIM * s.satz, zurueckgelegt: false }))
    feiereNeueRewards()
    s.ketteOk = true; s.ketteFehler = ''
    merke(`goldesel-erststake-${s.adresse}`, '') // Die Blockchain weiß es jetzt genauer.
  }
  catch (e) {
    console.warn('Stand der Blockchain nicht lesbar', e)
    s.ketteFehler = e instanceof Error ? e.message : String(e)
    if (s.ketteOk === null) s.ketteOk = false
    if (s.ketteOk === false) zeigeGemerktenStake()
  }
}

/**
 * Solange die Blockchain nicht lesbar ist, zeigt Goldesel den Stake, den der Nutzer hier selbst angelegt hat.
 * Das ist nur eine Notiz auf diesem Gerät und ersetzt den echten Stand nicht.
 */
function zeigeGemerktenStake() {
  try {
    const g = JSON.parse(merke(`goldesel-erststake-${s.adresse}`) || 'null') as { nim: number, validator: string } | null
    if (!g) return
    s.hatStaker = true; s.gestakt = g.nim; s.validator = g.validator; stake.aktiv = luna(g.nim)
  }
  catch { /* keine Notiz */ }
}

/** Lässt den Esel Gold spucken, wenn seit dem letzten Blick ein Reward dazugekommen ist. */
function feiereNeueRewards() {
  const schluessel = `goldesel-reward-${s.adresse}`
  const bekannt = merke(schluessel) // leer beim allerersten Blick, "-" solange es noch keinen Reward gab
  const neuester = s.rewards[0]?.hash ?? '-'
  merke(schluessel, neuester)
  if (!bekannt || bekannt === neuester || neuester === '-') return
  const bis = s.rewards.findIndex(r => r.hash === bekannt)
  const summe = s.rewards.slice(0, bis < 0 ? (bekannt === '-' ? undefined : 1) : bis).reduce((x, r) => x + r.nim, 0)
  ui.goldregen++
  melde(`Neuer Reward: ${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 }).format(summe)} NIM`)
}

/** Nach einer Transaktion dauert es etwas, bis die Blockchain sie zeigt. */
function ladeBald() { for (const sek of [4, 12, 30, 75]) setTimeout(() => void lade(), sek * 1000) }
async function sende<T>(auftrag: (n: Provider) => Promise<T>) {
  if (!nimiq) throw new Error('Nimiq Pay ist nicht erreichbar.')
  const ergebnis = await auftrag(nimiq)
  ladeBald()
  return ergebnis
}

// --- Aktionen. Beträge in NIM, Nimiq Pay rechnet in Luna. ---
export const senden = (n: number, an: string) => sende(p => p.sendBasicTransaction({ recipient: an.trim(), value: luna(n) }))

export async function staken(n: number, validatorId: string) {
  const neu = !s.hatStaker
  await sende(p => neu
    ? p.sendNewStakerTransaction({ delegation: validatorId, value: luna(n) })
    : p.sendStakeTransaction({ value: luna(n) }))
  // Ohne lesbare Blockchain merkt sich Goldesel selbst, was hier gestakt wurde.
  if (s.ketteOk === false) {
    merke(`goldesel-erststake-${s.adresse}`, JSON.stringify({ nim: (neu ? 0 : s.gestakt) + n, validator: neu ? validatorId : s.validator }))
    zeigeGemerktenStake()
  }
}

/** Nimmt n NIM aus dem aktiven Stake. Ein Rest unter 1 NIM wird mit freigegeben. */
export function freigeben(n: number) {
  const rest = stake.aktiv - luna(n)
  return sende(p => p.sendSetActiveStakeTransaction({ newActiveBalance: rest < LUNA ? 0 : rest }))
}
/** Macht eine Freigabe rückgängig: alles zählt wieder als aktiver Stake. */
export async function wiederStaken() {
  await sende(p => p.sendSetActiveStakeTransaction({ newActiveBalance: stake.aktiv + stake.inaktiv }))
  s.wechselZiel = ''; merke('goldesel-wechselziel', '')
}
/** Zwei Schritte, weil Nimiq sie getrennt verlangt: erst vormerken, dann auszahlen. */
export const abholen = () => sende(p => stake.vorgemerkt > 0
  ? p.sendRemoveStakeTransaction({ value: stake.vorgemerkt })
  : p.sendRetireStakeTransaction({ retireStake: stake.inaktiv }))

/**
 * Ein Wechsel geht nur, wenn der ganze Stake freigegeben und die Wartezeit vorbei ist.
 * Vorher wird der Stake freigegeben und das Ziel gemerkt.
 */
export async function validatorWechseln(id: string): Promise<'vorbereitet' | 'gewechselt'> {
  if (stake.aktiv > 0) {
    await sende(p => p.sendSetActiveStakeTransaction({ newActiveBalance: 0 }))
    s.wechselZiel = id; merke('goldesel-wechselziel', id)
    return 'vorbereitet'
  }
  await sende(p => p.sendUpdateStakerTransaction({ newDelegation: id, reactivateAllStake: true }))
  s.wechselZiel = ''; merke('goldesel-wechselziel', '')
  return 'gewechselt'
}
