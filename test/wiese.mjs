// Nimmt alle vier bewegten Szenen zu zwei Zeitpunkten auf und zeigt, wo sich etwas bewegt.
import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] })
const p = await b.newPage(); const fehler = []
p.on('pageerror', e => fehler.push(e.message)); p.on('console', m => m.type() === 'error' && fehler.push(m.text()))
await p.setViewport({ width: 500, height: 1400, deviceScaleFactor: 2 })
await p.goto('http://localhost:5199/test/wiese.html'); await p.waitForSelector('#c3'); await new Promise(r => setTimeout(r, 1500))
for (const i of [0, 1, 2]) { await p.screenshot({ path: `/tmp/st/alle-${i}.png` }); await new Promise(r => setTimeout(r, 2300)) }
console.log('FEHLER', fehler); await b.close()
