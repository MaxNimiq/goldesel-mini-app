import assert from 'node:assert/strict'
import { ordneEin, type Tx } from '../src/einordnen.ts'

const ICH = 'NQ11 AAAA AAAA AAAA AAAA AAAA AAAA AAAA AAAA', HTLC = 'NQ22 BBBB BBBB BBBB BBBB BBBB BBBB BBBB BBBB'
const POOL = 'NQ33 CCCC CCCC CCCC CCCC CCCC CCCC CCCC CCCC', FREMD = 'NQ44 DDDD DDDD DDDD DDDD DDDD DDDD DDDD DDDD'
const STAKING = 'NQ77 0000 0000 0000 0000 0000 0000 0000 0001'
let n = 0
const tx = (t: Partial<Tx>): Tx => ({ hash: `h${++n}`, von: FREMD, vonTyp: 'basic', an: ICH, anTyp: 'basic', luna: 100, zeit: n, ...t })
const arten = (txs: Tx[]) => ordneEin(txs, [ICH, HTLC], [POOL]).map(e => `${e.art}:${e.titel}:${e.luna}`)

assert.deepEqual(arten([tx({})]), ['empfangen:Empfangen:100'])
assert.deepEqual(arten([tx({ von: POOL })]), ['reward:Staking-Reward:100'], 'Direktauszahlung vom Validator')
assert.deepEqual(arten([tx({ von: POOL.replace(/ /g, '') })]), ['reward:Staking-Reward:100'], 'Leerzeichen in Adressen sind egal')
assert.deepEqual(arten([tx({ von: POOL, an: STAKING, anTyp: 'staking', daten: 'add-stake', staker: ICH })]), ['reward:Staking-Reward:100'], 'Reward wird dem Stake gutgeschrieben')
assert.deepEqual(arten([tx({ von: HTLC, vonTyp: 'htlc', an: STAKING, anTyp: 'staking', daten: 'add-stake', staker: ICH })]), ['gestakt:Gestakt:100'])
assert.deepEqual(arten([tx({ von: FREMD, vonTyp: 'htlc', an: STAKING, anTyp: 'staking', daten: 'create-staker' })]), ['gestakt:Gestakt:100'], 'Stake aus einem früheren HTLC')
assert.deepEqual(arten([tx({ von: ICH, an: STAKING, anTyp: 'staking', daten: 'add-stake', staker: FREMD })]), [], 'Einzahlung für jemand anderen')
assert.deepEqual(arten([tx({ von: ICH, an: STAKING, anTyp: 'staking', daten: 'set-active-stake', luna: 0 })]), ['freigegeben:Aktiven Stake geändert:0'])
assert.deepEqual(arten([tx({ von: STAKING, vonTyp: 'staking', an: ICH })]), ['freigegeben:Stake ausgezahlt:100'])
assert.deepEqual(arten([tx({ von: ICH, an: HTLC, anTyp: 'htlc' })]), [], 'Nimiq Pay füllt den HTLC')
assert.deepEqual(arten([tx({ von: ICH, an: FREMD, anTyp: 'htlc' })]), [], 'neuer HTLC, dessen Adresse noch unbekannt ist')
assert.deepEqual(arten([tx({ von: HTLC, vonTyp: 'htlc', an: FREMD })]), ['gesendet:Gesendet:-100'])
assert.deepEqual(arten([tx({ von: FREMD, an: FREMD })]), [], 'betrifft mich nicht')
assert.deepEqual(ordneEin([tx({ zeit: 1 }), tx({ zeit: 3 }), tx({ zeit: 2 })], [ICH], []).map(e => e.zeit), [3, 2, 1], 'neueste zuerst')
console.log('einordnen: alle Regeln bestanden')
