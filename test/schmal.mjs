import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const w = ms => new Promise(r => setTimeout(r, ms)); const err = []
await Promise.all([320, 360, 1280].map(async (width) => {
  const p = await (await b.createBrowserContext()).newPage(); p.on('pageerror', e => err.push(e.message))
  await p.setViewport({ width, height: 780 }); await p.goto('file:///tmp/goldesel/dist-prototyp/index.html'); await w(500)
  const k = async (t, sel = 'button') => { const ok = await p.evaluate((t, sel) => { const e = [...(document.querySelector('dialog[open]') || document).querySelectorAll(sel)].find(e => (e.getAttribute('aria-label') || e.textContent.trim()).startsWith(t)); if (!e || e.disabled) return false; e.click(); return true }, t, sel); if (!ok) err.push(width + ' nicht klickbar: ' + t); await w(200)
    const o = await p.evaluate(() => ({ breit: document.documentElement.scrollWidth - innerWidth, klein: [...document.querySelectorAll('button')].filter(e => e.offsetHeight && e.offsetHeight < 43.5).map(e => e.textContent) })); if (o.breit > 0 || o.klein.length) err.push([width, t, JSON.stringify(o)].join(' ')) }
  for (const t of ['Senden', 'Empfangen', 'Tauschen']) { await k(t); await k('Zurück') }
  await k('Zur Steuer'); await k('Steuern auszahlen'); await k('Beispiel'); await k('Alles'); await k('Senden', '.siegel'); await k('Senden', '.siegel'); await k('Zurück zum Esel')
  await k('Einstellungen'); await k('Fertig')
  await k('Staken', '.siegel'); await k('Freigeben'); await k('Alles'); await k('Freigeben', '.siegel'); await k('Freigeben', '.siegel'); await k('Zurück'); await k('Woche'); await w(1500)
  await p.screenshot({ path: `/tmp/st/b${width}.png` })
}))
console.log('FEHLER', err); await b.close()
