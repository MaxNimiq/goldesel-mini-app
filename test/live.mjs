// Prüft die Mini App mit einer nachgebauten Nimiq-Pay-Schnittstelle und einer nachgebauten Blockchain.
// Start: npx vite --port 5199 --strictPort, dann node test/live.mjs
import assert from 'node:assert/strict'
import puppeteer from 'puppeteer-core'

const URL = 'http://localhost:5199/'
const W = 'NQ11 AAAA AAAA AAAA AAAA AAAA AAAA AAAA AAAA', H = 'NQ22 BBBB BBBB BBBB BBBB BBBB BBBB BBBB BBBB'
const PUDDLE = 'NQ82 BHPS UR9K 07X1 X6QH 3DY3 J325 UCSP UHV3', SIAM = 'NQ35 YFBF ES7X R9PS 36R4 11FG 3HQF YL9Q NL2S'
const VALIDATOREN = [
  { address: SIAM, name: 'Siam Testnet Pool', fee: 0.05, payoutType: 'restake', payoutSchedule: 'Every 3 hours', score: { total: 0.99 }, logo: 'data:image/svg+xml;base64,AAAA' },
  { address: PUDDLE, name: 'Puddle', fee: 0.095, payoutType: 'direct', payoutSchedule: '', score: null, logo: 'https://example.com/x.png' },
]
const KETTE = `export async function lies(netz, adressen, validatoren) { window.__k.gelesen = { netz, adressen, validatoren }; if (window.__k.kaputt) throw new Error('kein Netz'); const k = window.__k; return { hoehe: k.hoehe, stakerAdresse: adressen[0], staker: k.staker && { ...k.staker }, txs: [...k.txs], rewardAdressen: [] } }`

/** Läuft in der Seite, bevor sie startet: Nimiq Pay und Blockchain als Attrappe. */
function attrappe(netz, W, H) {
  const k = window.__k = { hoehe: 1000, htlc: 110_000e5, wallet: 0, staker: null, txs: [], rufe: [], ablehnen: false, kaputt: false }
  const horcher = []
  const tx = (name, f) => async (p) => { k.rufe.push([name, p]); if (k.ablehnen) return { error: { type: 'PERMISSION_DENIED', message: 'User rejected' } }; f(p); return 'hash' + k.rufe.length }
  window.nimiqPay = { network: netz, language: 'de' }
  window.nimiq = {
    on: (e, f) => { horcher.push(f) },
    listAccounts: async () => { k.rufe.push(['listAccounts']); return [W, H] },
    getBalance: async a => a === H ? k.htlc : k.wallet,
    sendBasicTransaction: tx('sendBasicTransaction', (p) => { k.htlc -= p.value }),
    sendNewStakerTransaction: tx('sendNewStakerTransaction', (p) => { k.htlc -= p.value; k.staker = { aktiv: p.value, inaktiv: 0, freiAbBlock: null, vorgemerkt: 0, validator: p.delegation } }),
    sendStakeTransaction: tx('sendStakeTransaction', (p) => { k.htlc -= p.value; k.staker.aktiv += p.value }),
    sendSetActiveStakeTransaction: tx('sendSetActiveStakeTransaction', (p) => { const alles = k.staker.aktiv + k.staker.inaktiv; k.staker.aktiv = p.newActiveBalance; k.staker.inaktiv = alles - p.newActiveBalance; k.staker.freiAbBlock = k.staker.inaktiv ? k.hoehe + 1000 : null }),
    sendRetireStakeTransaction: tx('sendRetireStakeTransaction', (p) => { k.staker.inaktiv -= p.retireStake; k.staker.vorgemerkt += p.retireStake }),
    sendRemoveStakeTransaction: tx('sendRemoveStakeTransaction', (p) => { k.staker.vorgemerkt -= p.value; k.wallet += p.value }),
    sendUpdateStakerTransaction: tx('sendUpdateStakerTransaction', (p) => { k.staker.validator = p.newDelegation; if (p.reactivateAllStake) { k.staker.aktiv += k.staker.inaktiv; k.staker.inaktiv = 0; k.staker.freiAbBlock = null } }),
  }
  window.__neu = () => horcher.forEach(f => f([W, H]))
  // Das Nachladen nach einer Transaktion (4 bis 75 Sekunden) läuft im Test 20-mal schneller.
  const echt = window.setTimeout
  window.setTimeout = (f, ms, ...a) => echt(f, [4000, 12000, 30000, 75000].includes(ms) ? ms / 20 : ms, ...a)
}

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const warte = ms => new Promise(r => setTimeout(r, ms))

async function seite(netz, breite = 375) {
  const p = await (await browser.createBrowserContext()).newPage()
  const fehler = [], apis = []
  p.on('pageerror', e => fehler.push(e.message))
  await p.setViewport({ width: breite, height: 800, isMobile: true, hasTouch: true })
  await p.setRequestInterception(true)
  p.on('request', (r) => {
    if (r.url().includes('/src/kette.ts')) r.respond({ contentType: 'text/javascript', body: KETTE })
    else if (r.url().includes('validators-api')) apis.push(r.url()), r.respond({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(VALIDATOREN) })
    else r.continue()
  })
  if (netz) await p.evaluateOnNewDocument(attrappe, netz, W, H)
  await p.goto(URL); await p.waitForSelector('main:not(.laedt)')
  const h = {
    p, fehler, apis,
    text: () => p.evaluate(() => document.querySelector('.app').innerText.replace(/\s+/g, ' ')),
    k: f => p.evaluate(f),
    letzter: () => p.evaluate(() => window.__k.rufe.at(-1)),
    async klick(t, sel = 'button') {
      const ok = await p.evaluate((t, sel) => { const e = [...document.querySelectorAll(sel)].find(e => (e.getAttribute('aria-label') || e.textContent.trim()).startsWith(t)); if (!e || e.disabled) return false; e.click(); return true }, t, sel)
      assert.ok(ok, `nicht klickbar: ${t}`); await warte(120)
      const breit = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(breit <= 0, `${t}: ${breit}px zu breit`)
    },
    kann: (t, sel = 'button') => p.evaluate((t, sel) => { const e = [...document.querySelectorAll(sel)].find(e => e.textContent.trim().startsWith(t)); return !!e && !e.disabled }, t, sel),
    async tippe(sel, t) { await p.$eval(sel, (e) => { e.value = ''; e.dispatchEvent(new Event('input', { bubbles: true })) }); if (t) await p.type(sel, t); await warte(60) },
    /** Wartet, bis die App den Stand nach einer Transaktion neu gelesen hat. */
    async bis(teil) { await p.waitForFunction(t => document.querySelector('.app').innerText.replace(/\s+/g, ' ').includes(t), { timeout: 6000 }, teil).catch(async () => assert.fail(`"${teil}" fehlt in: ${await h.text()}`)) },
    bild: n => p.screenshot({ path: `/tmp/st/l-${n}.png` }),
  }
  return h
}

// 1. Testnet: der ganze Weg
{
  const a = await seite('testnet')
  assert.match(await a.text(), /Mit Nimiq Pay verbinden/)
  assert.deepEqual(await a.k(() => window.__k.rufe), [], 'kein Dialog beim Laden')
  await a.bild('1-verbinden')
  await a.klick('Mit Nimiq Pay verbinden'); await a.bis('Verbunden')
  assert.match(await a.text(), /Testnet · NIM ohne Geldwert/); assert.match(await a.text(), /Guthaben 110\.000NIM/)
  assert.deepEqual(await a.k(() => window.__k.gelesen), { netz: 'testnet', adressen: [W, H], validatoren: [SIAM, PUDDLE] })
  await a.bild('2-start')

  await a.klick('Staken', '.siegel'); await a.bis('Puddle')
  assert.match(await a.text(), /Siam Testnet Pool Rewards erhöhen den Stake, alle 3 Stunden Gebühr 5 %, Vertrauenswert 99 %/)
  assert.match(await a.text(), /Puddle Rewards kommen in die Wallet Gebühr 9,5 % ca\./)
  await a.tippe('#stake', '50'); assert.match(await a.text(), /mindestens 100 NIM/); assert.ok(!await a.kann('Staken', '.siegel'))
  await a.tippe('#stake', '100.000'); await a.klick('Puddle', '.validatoren label'); await a.bild('3-staken')
  await a.klick('Staken', '.siegel')
  assert.deepEqual(await a.letzter(), ['sendNewStakerTransaction', { delegation: PUDDLE, value: 100_000e5 }])
  await a.bis('Gestakt 100.000 In der Wallet 10.000')

  await a.klick('Staken', '.siegel'); await a.tippe('#stake', '5000'); await a.klick('Staken', '.siegel')
  assert.deepEqual(await a.letzter(), ['sendStakeTransaction', { value: 5_000e5 }])
  await a.bis('Gestakt 105.000')

  await a.klick('Staken', '.siegel'); await a.klick('Freigeben')
  await a.tippe('#stake', '104950'); assert.match(await a.text(), /Es müssen 100 NIM gestakt bleiben/); assert.ok(!await a.kann('Freigeben', '.siegel'))
  await a.tippe('#stake', '5000'); await a.klick('Freigeben', '.siegel')
  assert.deepEqual(await a.letzter(), ['sendSetActiveStakeTransaction', { newActiveBalance: 100_000e5 }])
  await a.bis('Wartet auf Freigabe 5.000 NIM frei ab ca.'); await a.bild('4-wartet')
  assert.ok(!await a.kann('5.000 NIM zur Auszahlung'), 'vor Ablauf der Wartezeit nicht abholbar')

  await a.k(() => { window.__k.hoehe = 2500; window.__neu() }); await a.bis('zur Auszahlung vormerken')
  await a.klick('5.000 NIM zur Auszahlung'); assert.deepEqual(await a.letzter(), ['sendRetireStakeTransaction', { retireStake: 5_000e5 }])
  await a.bis('in die Wallet holen'); await a.bild('5-vorgemerkt')
  await a.klick('5.000 NIM in die Wallet'); assert.deepEqual(await a.letzter(), ['sendRemoveStakeTransaction', { value: 5_000e5 }])
  await a.bis('Gestakt 100.000 NIM Validator Puddle In der Wallet 5.000 NIM')
  await a.klick('Zurück'); assert.match(await a.text(), /davon 5\.000 NIM unterwegs zu dir/)

  // Validator wechseln: erst alles freigeben, nach der Wartezeit wechseln
  await a.klick('Staken', '.siegel'); await a.klick('Siam', '.validatoren label')
  assert.match(await a.text(), /Für einen Wechsel zu Siam Testnet Pool wird erst dein ganzer Stake freigegeben/)
  await a.tippe('#stake', '100'); assert.ok(!await a.kann('Staken', '.siegel'), 'kein Staken bei anderem Validator'); await a.tippe('#stake', '')
  await a.klick('Wechsel vorbereiten'); assert.deepEqual(await a.letzter(), ['sendSetActiveStakeTransaction', { newActiveBalance: 0 }])
  await a.bis('Wartet auf Freigabe 100.000 NIM'); assert.ok(!await a.kann('Validator wechseln'), 'Wechsel erst nach der Wartezeit')
  await a.k(() => { window.__k.hoehe = 5000; window.__neu() }); await a.bis('zur Auszahlung vormerken'); await a.bild('6-wechsel')
  await a.klick('Validator wechseln'); assert.deepEqual(await a.letzter(), ['sendUpdateStakerTransaction', { newDelegation: SIAM, reactivateAllStake: true }])
  await a.bis('Gestakt 100.000 NIM Validator Siam Testnet Pool')

  // Senden, auch mit Ablehnung im Dialog
  await a.klick('Zurück'); await a.klick('Senden'); await a.tippe('#adresse', 'NQ07 0000 0000 0000 0000 0000 0000 0000 0000'); await a.tippe('#menge', '1000')
  await a.k(() => { window.__k.ablehnen = true }); await a.klick('Senden', '.siegel'); await a.bis('Abgebrochen. Es wurde nichts gesendet.')
  assert.match(await a.text(), /Nimiq-Adresse/, 'bleibt nach Abbruch auf der Seite')
  await a.k(() => { window.__k.ablehnen = false }); await a.klick('Senden', '.siegel')
  assert.deepEqual(await a.letzter(), ['sendBasicTransaction', { recipient: 'NQ07 0000 0000 0000 0000 0000 0000 0000 0000', value: 1_000e5 }])
  await a.bis('In der Wallet 4.000')

  // Reward: Direktauszahlung vom Validator lässt den Esel Gold spucken
  assert.equal(await a.p.$$eval('.muenze', m => m.length), 0)
  await a.k(() => { const k = window.__k; k.wallet += 12.5e5; k.txs.push({ hash: 'r1', von: 'NQ35 YFBF ES7X R9PS 36R4 11FG 3HQF YL9Q NL2S', vonTyp: 'basic', an: 'NQ11 AAAA AAAA AAAA AAAA AAAA AAAA AAAA AAAA', anTyp: 'basic', luna: 12.5e5, zeit: Date.now() }); window.__neu() })
  await a.bis('Neuer Reward: 12,5 NIM'); assert.ok(await a.p.$$eval('.muenze', m => m.length) > 10, 'Münzen fallen'); await a.bild('7-reward')
  assert.match(await a.text(), /Staking-Reward .* \+12,5 NIM/)
  await a.klick('Zur Steuerrücklage'); assert.match(await a.text(), /Deine Rewards Staking-Reward .* \+12,5 NIM/)
  await a.klick('Zurück zum Esel'); await a.klick('Tauschen'); assert.match(await a.text(), /kommt mit dem nächsten Schritt/); await a.klick('Zurück')
  await a.klick('Empfangen'); assert.match(await a.text(), /NQ11 AAAA AAAA/); await a.bild('8-empfangen')
  await a.klick('Zurück'); await a.klick('Einstellungen'); assert.match(await a.text(), /Netzwerk Nimiq Testnet Wallet Nimiq Pay/)
  assert.deepEqual(a.fehler, [])
}

// 2. Blockchain nicht lesbar: Guthaben geht, Staken ist gesperrt
{
  const a = await seite('testnet', 360)
  await a.k(() => { window.__k.kaputt = true }); await a.klick('Mit Nimiq Pay verbinden'); await a.bis('Stake nicht lesbar')
  assert.match(await a.text(), /Dein Stake konnte nicht aus der Blockchain gelesen werden/)
  await a.klick('Staken', '.siegel'); await a.tippe('#stake', '500'); assert.ok(!await a.kann('Staken', '.siegel')); await a.bild('9-kaputt')
  assert.match(await a.text(), /Grund: kein Netz/)
  // Wer noch nie gestakt hat, darf trotzdem den ersten Stake anlegen.
  await a.p.click('.haken input'); assert.ok(await a.kann('Staken', '.siegel')); await a.klick('Staken', '.siegel')
  await a.bis('Gestakt 500'); assert.equal((await a.letzter())[0], 'sendNewStakerTransaction')
  await warte(300); assert.match(await a.text(), /Gestakt 500/); await a.bild('9b-erststake')
  await a.k(() => { window.__k.kaputt = false }); await a.bis('Verbunden') // Das Nachladen nach dem Staken liest den Stake jetzt wieder.
  assert.deepEqual(a.fehler, [])
}

// 3. Mainnet: verbindet sich, warnt vor echtem Guthaben und liest das Mainnet
{
  const a = await seite('mainnet')
  assert.match(await a.text(), /Vorabversion mit echtem Guthaben/); assert.deepEqual(await a.k(() => window.__k.rufe), []); await a.bild('10-mainnet')
  await a.klick('Mit Nimiq Pay verbinden'); await a.bis('Verbunden')
  assert.match(await a.text(), /Vorabversion · echtes Guthaben .* Guthaben 110\.000NIM Eurowerte folgen/)
  assert.equal(await a.k(() => window.__k.gelesen.netz), 'mainnet'); assert.ok(a.apis.at(-1).includes('validators-api-main.'), 'Validator-Liste vom Mainnet')
  await a.klick('Einstellungen'); assert.match(await a.text(), /Netzwerk Nimiq Mainnet/)
  assert.deepEqual(a.fehler, [])
}

// 4. Außerhalb von Nimiq Pay: Beispieldaten mit klarem Hinweis
{
  const a = await seite(null)
  assert.match(await a.text(), /Beispieldaten · nicht in Nimiq Pay/); await a.klick('Woche vorspulen'); assert.match(await a.text(), /Eine Woche später/)
  assert.deepEqual(a.fehler, [])
}
console.log('live: alle Abläufe bestanden')
await browser.close()
