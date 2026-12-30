// Einzige Stelle, über die die Oberfläche etwas am Guthaben ändert.
// Mit Beispieldaten ändern die Aufrufe nur den Zustand. In Nimiq Pay lösen sie echte Transaktionen aus.
import * as beispiel from './store'
import { s } from './store'

// Im Modus "prototyp" ist __LIVE__ false, und der ganze Code für Nimiq Pay fällt aus dem Build.
const live = () => import('./live')

/** Beim Start: In Nimiq Pay die Schnittstelle holen, sonst bei den Beispieldaten bleiben. */
export async function starte() {
  if (!__LIVE__) return
  const l = await live()
  if (l.inNimiqPay()) await l.starte()
}
export async function verbinde() { if (__LIVE__) await (await live()).verbinde() }
export async function neuLaden() { if (__LIVE__ && s.live) { s.ketteOk = null; await (await live()).lade() } }
export function zuBeispieldaten() { beispiel.zuruecksetzen() }

export async function staken(n: number, validatorId: string) {
  if (__LIVE__ && s.live) await (await live()).staken(n, validatorId)
  else beispiel.staken(n, validatorId)
}
export async function freigeben(n: number) {
  if (__LIVE__ && s.live) await (await live()).freigeben(n)
  else beispiel.freigeben(n)
}
export async function wiederStaken() { if (__LIVE__ && s.live) await (await live()).wiederStaken() }
export async function abholen() {
  if (__LIVE__ && s.live) await (await live()).abholen()
  else beispiel.abholen()
}
export async function validatorWechseln(id: string): Promise<'vorbereitet' | 'gewechselt'> {
  if (__LIVE__ && s.live) return (await live()).validatorWechseln(id)
  beispiel.validatorWechseln(id)
  return 'gewechselt'
}
export async function senden(n: number, an: string) {
  if (__LIVE__ && s.live) await (await live()).senden(n, an)
  else beispiel.senden(n)
}
