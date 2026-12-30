// Zustand der App. Ohne Nimiq Pay stehen hier Beispieldaten, und die Funktionen unter "Aktionen" ändern nur sie.
// In Nimiq Pay füllt src/live.ts denselben Zustand mit echten Werten. Aufgerufen wird beides über src/wallet.ts.
import { computed, reactive } from 'vue'

/** id ist im Beispiel ein Buchstabe, in Nimiq Pay die Adresse des Validators. */
export interface Validator { id: string, name: string, gebuehr: number | null, auszahlung: 'direkt' | 'stake', vertrauen: number | null, takt?: string, logo?: string }
export interface Reward { id: number, hash?: string, datum: Date, nim: number, eur: number, steuer: number, zurueckgelegt: boolean }
export interface Vorgang { id: number, datum: Date, art: 'reward' | 'gesendet' | 'empfangen' | 'getauscht' | 'gestakt' | 'freigegeben' | 'steuer', titel: string, nim?: number, usdc?: number, eur: number, steuer?: number }

export const KURS_NIM = 0.001 // Euro je NIM, Beispielkurs
export const KURS_USDC = 0.9 // Euro je USDC, Beispielkurs
export const TAUSCHGEBUEHR = 0.005 // Beispielwert, echte Angebote kommen später von Fastspot
export const REWARD_JAHR = 0.104 // Richtwert für NIM von goldesel.app
export const DEMO_ADRESSE = 'NQ00 GDSE BE1S P1E1 ADRE SSE0 N1CH TSEN DEN0' // absichtlich ungültige Prüfsumme

export const BEISPIEL_VALIDATOREN: Validator[] = [
  { id: 'a', name: 'Eichenhain', gebuehr: 0.05, auszahlung: 'direkt', vertrauen: 0.97 },
  { id: 'b', name: 'Burgwacht', gebuehr: 0.08, auszahlung: 'direkt', vertrauen: 0.94 },
  { id: 'c', name: 'Silberbach', gebuehr: 0.03, auszahlung: 'stake', vertrauen: 0.91 },
  { id: 'd', name: 'Mühlental', gebuehr: 0.1, auszahlung: 'stake', vertrauen: 0.82 },
]
export const rewardNachGebuehr = (v: Validator) => REWARD_JAHR * (1 - (v.gebuehr ?? 0))

export const stufen = [
  { ab: 0, name: 'Junger Esel' },
  { ab: 1_000_000, name: 'Ausgewachsener Esel' },
  { ab: 5_000_000, name: 'Esel mit Satteltaschen' },
  { ab: 10_000_000, name: 'Esel mit Goldkörben' },
]

let nr = 0
export const neueNr = () => ++nr
/** Felder, die nur in Nimiq Pay gefüllt werden. */
const BASIS = {
  /** true, sobald die App in Nimiq Pay mit echten Daten läuft */
  live: false,
  netz: '' as '' | 'mainnet' | 'testnet',
  verbunden: false,
  /** Wallet-Adresse zum Empfangen */
  adresse: '',
  /** NIM, die auf der Wallet-Adresse angekommen, aber noch nicht nutzbar sind */
  unterwegs: 0,
  /** Stand aus der Blockchain: null solange er lädt, sonst ob das Laden geklappt hat */
  ketteOk: null as boolean | null,
  /** Grund, warum der Stake nicht lesbar war, zur Fehlersuche */
  ketteFehler: '',
  hatStaker: false,
  /** Stake, der schon zur Auszahlung vorgemerkt ist (in Nimiq: retired) */
  vorgemerkt: 0,
  /** Wann der wartende Stake frei wird */
  freiAb: null as Date | null,
  /** Validator, zu dem nach der Wartezeit gewechselt werden soll */
  wechselZiel: '',
  validatorenFehler: false,
}
function anfang() {
  const heute = new Date()
  const rewards: Reward[] = []
  const vorgaenge: Vorgang[] = []
  // Zwölf Wochen Vorgeschichte mit einem Reward je Woche, die letzten drei sind noch nicht zurückgelegt.
  for (let w = 12; w >= 1; w--) {
    const datum = new Date(heute.getTime() - w * 7 * 864e5)
    const n = 4_680 + ((w * 137) % 420)
    const e = n * KURS_NIM * (1 - w * 0.012)
    const r = { id: ++nr, datum, nim: n, eur: e, steuer: e * 0.4, zurueckgelegt: w > 3 }
    rewards.unshift(r)
    vorgaenge.unshift({ id: ++nr, datum, art: 'reward', titel: 'Staking-Reward', nim: n, eur: e, steuer: r.steuer })
  }
  return {
    ...BASIS,
    validatoren: BEISPIEL_VALIDATOREN,
    frei: 420_000,
    gestakt: 2_400_000,
    inFreigabe: 0,
    freigegeben: 0,
    validator: 'a',
    investiert: 2_310,
    usdc: rewards.filter(r => r.zurueckgelegt).reduce((s, r) => s + r.steuer, 0) / KURS_USDC,
    ausgezahlt: 0,
    satz: 0.4,
    heute,
    rewards,
    vorgaenge,
  }
}
export const s = reactive(anfang())
export const zuruecksetzen = () => Object.assign(s, anfang())
/** Leerer Zustand für Nimiq Pay, bevor echte Werte geladen sind. */
export function leeren(netz: 'mainnet' | 'testnet') {
  Object.assign(s, anfang(), { live: true, netz, validatoren: [], frei: 0, gestakt: 0, validator: '', investiert: 0, usdc: 0, rewards: [], vorgaenge: [] })
}

const UNBEKANNT: Validator = { id: '', name: 'Kein Validator', gebuehr: null, auszahlung: 'direkt', vertrauen: null }
export const validator = computed(() => s.validatoren.find(v => v.id === s.validator) ?? { ...UNBEKANNT, id: s.validator, name: s.validator ? 'Unbekannter Validator' : 'Kein Validator' })
export const nimGesamt = computed(() => s.frei + s.unterwegs + s.gestakt + s.inFreigabe + s.freigegeben + s.vorgemerkt)
export const guthaben = computed(() => nimGesamt.value * KURS_NIM)
/** Rewards, die noch als NIM vorhanden sind. Der zurückgelegte Teil liegt in USDC. */
export const rewardsBehalten = computed(() => s.rewards.reduce((x, r) => x + r.eur - (r.zurueckgelegt ? r.steuer : 0), 0))
export const kursgewinn = computed(() => guthaben.value - s.investiert - rewardsBehalten.value)
export const offen = computed(() => s.rewards.filter(r => !r.zurueckgelegt))
export const offenEur = computed(() => offen.value.reduce((x, r) => x + r.steuer, 0))
export const steuerErwartet = computed(() => s.rewards.reduce((x, r) => x + r.steuer, 0) - s.ausgezahlt)
export const ruecklage = computed(() => s.usdc * KURS_USDC)
export const deckung = computed(() => steuerErwartet.value > 0.005 ? Math.min(1, ruecklage.value / steuerErwartet.value) : 1)
export const stufe = computed(() => stufen.reduce((i, st, j) => s.gestakt >= st.ab ? j : i, 0))

// --- Aktionen auf den Beispieldaten ---
const eintrag = (v: Omit<Vorgang, 'id' | 'datum'>) => s.vorgaenge.unshift({ ...v, id: ++nr, datum: new Date(s.heute) })

export function staken(n: number, validatorId: string) {
  s.frei -= n; s.gestakt += n; s.validator = validatorId
  eintrag({ art: 'gestakt', titel: 'Gestakt', nim: n, eur: n * KURS_NIM })
}
export function freigeben(n: number) { s.gestakt -= n; s.inFreigabe += n; eintrag({ art: 'freigegeben', titel: 'Freigabe gestartet', nim: n, eur: n * KURS_NIM }) }
export function abholen() {
  const n = s.freigegeben
  s.frei += n; s.freigegeben = 0
  eintrag({ art: 'freigegeben', titel: 'Stake ausgezahlt', nim: n, eur: n * KURS_NIM })
}
export function validatorWechseln(id: string) { s.validator = id }
export function senden(n: number) { s.frei -= n; s.investiert -= n * KURS_NIM; eintrag({ art: 'gesendet', titel: 'Gesendet', nim: -n, eur: -n * KURS_NIM }) }
export function empfangen(n: number) { s.frei += n; s.investiert += n * KURS_NIM; eintrag({ art: 'empfangen', titel: 'Empfangen', nim: n, eur: n * KURS_NIM }) }

export const angebot = (betrag: number, nachUsdc: boolean) => nachUsdc
  ? betrag * KURS_NIM / KURS_USDC * (1 - TAUSCHGEBUEHR)
  : betrag * KURS_USDC / KURS_NIM * (1 - TAUSCHGEBUEHR)

export function tauschen(betrag: number, nachUsdc: boolean) {
  const erhalten = angebot(betrag, nachUsdc)
  if (nachUsdc) { s.frei -= betrag; s.usdc += erhalten; s.investiert -= betrag * KURS_NIM; eintrag({ art: 'getauscht', titel: 'NIM in USDC', nim: -betrag, usdc: erhalten, eur: erhalten * KURS_USDC }) }
  else { s.usdc -= betrag; s.frei += erhalten; s.investiert += erhalten * KURS_NIM; eintrag({ art: 'getauscht', titel: 'USDC in NIM', nim: erhalten, usdc: -betrag, eur: erhalten * KURS_NIM }) }
}
/** NIM, die für die offene Rücklage nötig sind, inklusive Tauschgebühr. */
export const ruecklageNim = computed(() => offenEur.value / KURS_NIM / (1 - TAUSCHGEBUEHR))
export function zuruecklegen() {
  const n = ruecklageNim.value, u = offenEur.value / KURS_USDC
  s.frei -= n; s.usdc += u
  s.investiert -= n * KURS_NIM - offenEur.value // Die Gebühr mindert das eigene Geld, nicht die Rewards.
  offen.value.slice().forEach((r) => { r.zurueckgelegt = true })
  eintrag({ art: 'getauscht', titel: 'Steuer zurückgelegt', nim: -n, usdc: u, eur: u * KURS_USDC })
}
export function steuerAuszahlen(u: number) { s.usdc -= u; s.ausgezahlt += u * KURS_USDC; eintrag({ art: 'steuer', titel: 'Steuerrücklage ausgezahlt', usdc: -u, eur: -u * KURS_USDC }) }

/** Nur im Prototyp: springt eine Woche weiter und zahlt den Reward aus. */
export function wocheWeiter(): Reward | null {
  s.heute = new Date(s.heute.getTime() + 7 * 864e5)
  s.freigegeben += s.inFreigabe; s.inFreigabe = 0
  const v = validator.value
  const n = s.gestakt * rewardNachGebuehr(v) * 7 / 365
  if (n < 1) return null
  if (v.auszahlung === 'direkt') s.frei += n; else s.gestakt += n
  const e = n * KURS_NIM
  const r: Reward = { id: ++nr, datum: new Date(s.heute), nim: n, eur: e, steuer: e * s.satz, zurueckgelegt: false }
  s.rewards.unshift(r)
  eintrag({ art: 'reward', titel: 'Staking-Reward', nim: n, eur: e, steuer: r.steuer })
  return r
}

/** CSV für die Steuerunterlagen, Trennzeichen Semikolon wie in deutschem Excel. */
export function csv(jahr: number): string {
  const z = (n: number) => n.toFixed(2).replace('.', ',')
  const zeilen = s.vorgaenge.filter(v => v.datum.getFullYear() === jahr).slice().reverse()
    .map(v => [v.datum.toLocaleDateString('de-DE'), v.titel, v.nim === undefined ? '' : z(v.nim), v.usdc === undefined ? '' : z(v.usdc), z(v.eur)].join(';'))
  return ['Datum;Vorgang;NIM;USDC;Wert in Euro', ...zeilen].join('\n')
}
