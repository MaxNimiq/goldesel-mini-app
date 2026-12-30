// Lädt den fertigen Build mit dem echten Light Client (WebAssembly) und einer nachgebauten Nimiq-Pay-Schnittstelle.
// Zeigt, ob der Client im Browser startet. Ohne Zugang zum Nimiq-Netz endet es mit "Stake nicht lesbar".
import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const p = await b.newPage(); const log = []
p.on('pageerror', e => log.push('FEHLER ' + e.message)); p.on('console', m => log.push(m.type() + ' ' + m.text().slice(0, 200)))
p.on('requestfailed', r => log.push('NETZ ' + r.url().slice(0, 90) + ' ' + r.failure()?.errorText))
p.on('workercreated', w => log.push('WORKER ' + w.url().slice(0, 80)))
const ws = []; const cdp = await p.createCDPSession(); await cdp.send('Network.enable'); cdp.on('Network.webSocketCreated', e => ws.push(e.url))
await p.setViewport({ width: 375, height: 800 })
await p.evaluateOnNewDocument(() => { window.nimiqPay = { network: 'testnet' }; window.nimiq = { on() {}, listAccounts: async () => ['NQ35 YFBF ES7X R9PS 36R4 11FG 3HQF YL9Q NL2S'], getBalance: async () => 5e5 } })
await p.goto('http://localhost:4173/'); await p.waitForSelector('main:not(.laedt)')
await p.evaluate(() => [...document.querySelectorAll('button')].find(e => e.textContent.includes('verbinden')).click())
await new Promise(r => setTimeout(r, Number(process.argv[2] ?? 12000)))
console.log(await p.evaluate(() => document.querySelector('.app').innerText.replace(/\s+/g, ' ').slice(0, 200)))
console.log('WEBSOCKETS', ws); console.log(log.slice(0, 25).join('\n'))
await b.close()
