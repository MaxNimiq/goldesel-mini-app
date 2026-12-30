// Lädt den Prototyp wie ein Artifact: in einem abgeschotteten iframe. Vergleicht zwei Aufnahmen.
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
const html = fs.readFileSync('/tmp/goldesel/dist-prototyp/index.html', 'utf8')
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] })
const p = await b.newPage(); const log = []
p.on('pageerror', e => log.push('FEHLER ' + e.message)); p.on('console', m => log.push(m.type() + ' ' + m.text().slice(0, 300)))
await p.setViewport({ width: 420, height: 800 })
await p.setContent('<iframe id="f" sandbox="allow-scripts" style="width:400px;height:780px;border:0"></iframe>')
await p.evaluate((h) => { document.getElementById('f').srcdoc = h }, html)
await new Promise(r => setTimeout(r, 4000))
const f = p.frames().find(x => x !== p.mainFrame())
console.log(await f.evaluate(() => { const c = document.querySelector('canvas.leinwand'); return c ? [c.className, c.width, c.height] : 'keine Leinwand' }))
await p.screenshot({ path: '/tmp/st/r0.png' }); await new Promise(r => setTimeout(r, 3000)); await p.screenshot({ path: '/tmp/st/r1.png' })
console.log(log.slice(0, 8).join('\n')); await b.close()
