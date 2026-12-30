import { reactive } from 'vue'
import { s } from './store'

export type Seite = 'start' | 'steuer' | 'staken' | 'senden' | 'empfangen' | 'tauschen' | 'zuruecklegen' | 'auszahlen' | 'einstellungen' | 'export'
export interface Bestaetigung { titel: string, zeilen: [string, string][], hinweis?: string, knopf: string, dann: () => void | Promise<void> }

export const ui = reactive({ seite: 'start' as Seite, zurueck: 'start' as Seite, bestaetigung: null as Bestaetigung | null, meldung: '', goldregen: 0, beschaeftigt: false })

export function gehe(seite: Seite) {
  if (ui.seite === 'start' || ui.seite === 'steuer') ui.zurueck = ui.seite
  ui.seite = seite
  window.scrollTo(0, 0)
}
let uhr = 0
export function melde(text: string) { ui.meldung = text; clearTimeout(uhr); uhr = window.setTimeout(() => { ui.meldung = '' }, 5000) }

/** Text für eine Erfolgsmeldung: In Nimiq Pay ist die Transaktion erst gesendet, noch nicht bestätigt. */
export const erfolg = (beispieltext: string) => s.live ? 'Gesendet. Die Blockchain bestätigt es in wenigen Sekunden.' : beispieltext

/** Übersetzt Fehler der Nimiq-Pay-Schnittstelle. Ein Abbruch durch den Nutzer ist kein Fehler. */
export function fehlertext(e: unknown): string {
  const f = e as { type?: string, message?: string }
  if (f?.type === 'PERMISSION_DENIED') return 'Abgebrochen. Es wurde nichts gesendet.'
  if (f?.type === 'NETWORK_ERROR') return 'Keine Verbindung zum Netzwerk. Prüfe bitte, ob die Transaktion ankam, bevor du es noch einmal versuchst.'
  if (f?.type === 'INVALID_TRANSACTION') return `Nimiq Pay hat die Transaktion abgelehnt${f.message ? `: ${f.message}` : '.'}`
  if (f?.type === 'UNKNOWN_REQUEST') return 'Deine Version von Nimiq Pay kann das noch nicht. Bitte aktualisiere die App.'
  return `Das hat nicht geklappt${f?.message ? `: ${f.message}` : '.'}`
}

/** Führt eine Aktion aus, sperrt solange die Knöpfe und meldet Fehler. */
export async function fuehreAus(aktion: () => void | Promise<void>) {
  if (ui.beschaeftigt) return
  ui.beschaeftigt = true
  try { await aktion() }
  catch (e) { melde(fehlertext(e)) }
  finally { ui.beschaeftigt = false }
}

/**
 * Mit Beispieldaten zeigt Goldesel selbst eine Rückfrage, die für den Dialog von Nimiq Pay steht.
 * In Nimiq Pay fragt die Wallet selbst, eine zweite Rückfrage davor wäre doppelt.
 */
export function bestaetigen(b: Bestaetigung) {
  if (s.live) void fuehreAus(b.dann)
  else ui.bestaetigung = b
}
