import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const p = await b.newPage(); const err = []
p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'error' && err.push(m.text()))
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
await p.goto('file:///tmp/goldesel/dist-prototyp/index.html'); await new Promise(r => setTimeout(r, 600))
const w = ms => new Promise(r => setTimeout(r, ms))
let i = 0; const shot = async n => { await w(350); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) err.push(`${n}: ${o}px zu breit`); await p.screenshot({ path: `/tmp/st/s${String(++i).padStart(2, '0')}-${n}.png` }) }
const klick = async (t, sel = 'button') => { const ok = await p.evaluate((t, sel) => { const root = document.querySelector('dialog[open]') || document; const e = [...root.querySelectorAll(sel)].find(e => (e.getAttribute('aria-label') || e.textContent.trim()).startsWith(t)); if (!e || e.disabled) return false; e.click(); return true }, t, sel); if (!ok) err.push('Nicht klickbar: ' + t); await w(250) }
const tippe = async (sel, t) => { await p.click(sel, { clickCount: 3 }); await p.type(sel, t); await w(100) }
const text = () => p.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 260))
await shot('start'); console.log(await text())
await klick('Woche'); await w(900); await shot('reward')
await klick('Zur Steuer'); await shot('steuer'); console.log(await text())
await klick('Bericht für'); await shot('bericht'); await klick('Zurück')
await p.evaluate(() => document.querySelector('.faellig').click()); await shot('zuruecklegen'); await klick('Zurücklegen'); await shot('bestaetigen'); await klick('Tauschen und'); await shot('steuer-voll'); console.log(await text())
await klick('Zurück zum Esel'); await klick('Staken'); await shot('staken')
await tippe('#stake', '999.999.999'); await shot('staken-fehler'); await klick('50 %'); await klick('Staken', '.siegel'); await klick('Staken', '.siegel'); await shot('start-nach')
await klick('Staken', '.siegel'); await klick('Freigeben'); await tippe('#stake', '100000'); await klick('Freigeben', '.siegel'); await klick('Freigeben', '.siegel'); await shot('freigabe'); await klick('Woche'); await klick('Staken', '.siegel'); await klick('10', '.faellig'); await klick('Abholen', '.siegel'); await klick('Zurück')
await klick('Senden'); await klick('Beispiel'); await tippe('#menge', '1000'); await shot('senden'); await klick('Senden', '.siegel'); await klick('Senden', '.siegel')
await klick('Tauschen'); await tippe('#tausch', '50000'); await shot('tauschen'); await klick('Tauschen', '.siegel'); await klick('Abbrechen'); await klick('Richtung'); await klick('Zurück')
for (let k = 0; k < 17; k++) { await klick('Empfangen'); if (!k) await shot('empfangen'); await klick('Zahlung'); if (k === 6 || k === 16) { await klick('Staken', '.siegel'); await klick('Alles'); await klick('Staken', '.siegel'); await klick('Staken', '.siegel'); await w(1300); await klick('Woche'); await w(1800); await shot('stufe' + k); console.log(await text()) } }
await klick('Einstellungen'); await shot('einstellungen')
console.log('FEHLER', err); await b.close()
