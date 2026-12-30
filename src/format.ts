const nf = (min: number, max: number) => new Intl.NumberFormat('de-DE', { minimumFractionDigits: min, maximumFractionDigits: max })
export const eur = (n: number) => `${nf(2, 2).format(Math.abs(n) < 0.005 ? 0 : n)} €`
export const eurGanz = (n: number) => nf(0, 0).format(n)
export const nim = (n: number) => `${nf(0, 0).format(n)} NIM`
export const usdc = (n: number) => `${nf(2, 2).format(n)} USDC`
export const prozent = (n: number) => `${nf(0, 1).format(n * 100)} %`
export const datum = (d: Date) => d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' })

/** Liest deutsche Eingaben: 1.250,5 wird 1250.5 */
export function zahl(s: string): number {
  const n = Number(s.trim().replace(/[.\s]/g, '').replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? n : 0
}

/** Prüft Aufbau und Prüfsumme einer Nimiq-Adresse (IBAN-Verfahren). */
export function istNimiqAdresse(eingabe: string): boolean {
  const a = eingabe.replace(/\s/g, '').toUpperCase()
  if (!/^NQ\d{2}[0-9A-HJ-NP-VXY]{32}$/.test(a)) return false
  const ziffern = (a.slice(4) + a.slice(0, 4)).replace(/[A-Z]/g, c => String(c.charCodeAt(0) - 55))
  let rest = 0
  for (const z of ziffern) rest = (rest * 10 + Number(z)) % 97
  return rest === 1
}
export const istPolygonAdresse = (a: string) => /^0x[0-9a-fA-F]{40}$/.test(a.trim())
