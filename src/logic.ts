/** Kolumny szablonu liczone jako liczba × stawka. Kolumna G (zajęcia grupowe) to od razu kwota. */
export const COLS = ['B', 'C', 'D', 'E', 'F', 'H'] as const
export type Col = (typeof COLS)[number]
export type Rates = Record<Col, number>
export interface Group { name: string; people: number; amount: number }
export type Day = Partial<Record<Col, number>> & { groups?: Group[]; note?: string; notWorking?: boolean }
export type Days = Record<string, Day>

export const LABEL: Record<Col, string> = {
  B: 'Terapia manualna', C: 'Trening medyczny', D: 'Trening medyczny (pakiet)',
  E: 'Pierwsza wizyta', F: 'Terapia manualna (pakiet)', H: 'Terapia FSM',
}
export const NO_RATES: Rates = { B: 0, C: 0, D: 0, E: 0, F: 0, H: 0 }
export const MONTHS = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień']
export const DOW = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'sb']

export const MAX_VALUE = 1_000_000_000
export const round = (n: number) => Number.isFinite(n) && n >= -MAX_VALUE && n <= MAX_VALUE
  ? Math.round((n + Number.EPSILON) * 100) / 100
  : 0
export const pad = (n: number) => String(n).padStart(2, '0')

// ---- daty; miesiąc zapisujemy jako "RRRR-MM" ----
export const ymOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
export const split = (ym: string) => ym.split('-').map(Number) as [number, number]
export const shiftMonth = (ym: string, by: number) => { const [y, m] = split(ym); return ymOf(new Date(y, m - 1 + by, 1)) }
export const lastDay = (ym: string) => { const [y, m] = split(ym); return new Date(y, m, 0).getDate() }
export const weekday = (ym: string, d: number) => { const [y, m] = split(ym); return new Date(y, m - 1, d).getDay() }
export const monthName = (ym: string) => { const [y, m] = split(ym); return `${MONTHS[m - 1]} ${y}` }

/** Święta ustawowo wolne od pracy w Polsce, jako "MM-DD". */
export function holidays(year: number): Set<string> {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114
  const move = (k: number) => { const d = new Date(year, Math.floor(n / 31) - 1, (n % 31) + 1 + k); return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
  const fixed = ['01-01', '01-06', '05-01', '05-03', '08-15', '11-01', '11-11', '12-25', '12-26']
  if (year >= 2025) fixed.push('12-24')
  return new Set([...fixed, move(0), move(1), move(49), move(60)])
}

/** Dni robocze bez żadnego wpisu, do dziś włącznie. */
export function missingDays(ym: string, days: Days, now = new Date()): number[] {
  const current = ymOf(now)
  if (ym > current) return []
  const [y, m] = split(ym), free = holidays(y)
  const end = ym === current ? now.getDate() : lastDay(ym)
  return Array.from({ length: end }, (_, i) => i + 1)
    .filter(d => weekday(ym, d) % 6 && !free.has(`${pad(m)}-${pad(d)}`) && isEmpty(days[d]))
}

export const isEmpty = (d?: Day) => !d || (!COLS.some(c => d[c]) && !d.groups?.length && !d.note?.trim() && !d.notWorking)

// ---- teksty ----
export const zl = (n: number) => n.toLocaleString('pl-PL', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' zł'
export const show = (n?: number) => (n ? String(n).replace('.', ',') : '')
export const num = (s: string) => { const v = parseFloat(s.replace(/\s/g, '').replace(',', '.')); return isFinite(v) && v > 0 ? round(v) : 0 }
export const mailRecipients = (s: string) => s.split(/[;,\n]/).map(v => v.trim()).filter(Boolean)
export const mailOk = (s: string) => {
  const recipients = mailRecipients(s)
  return (!s.trim() || recipients.length > 0) && recipients.every(v => /^\S+@\S+\.\S+$/.test(v))
}

export function people(n: number) {
  const d = n % 10, h = n % 100
  return `${n} ${n === 1 ? 'osoba' : d >= 2 && d <= 4 && !(h >= 12 && h <= 14) ? 'osoby' : 'osób'}`
}

/** Tekst do kolumny "uwagi", np. "2x zdrowy kręgosłup (3 osoby i 5 osób); L4" */
export function notes(day: Day) {
  const by = new Map<string, number[]>()
  for (const g of day.groups ?? []) {
    const k = g.name.trim() || 'zajęcia grupowe'
    by.set(k, [...(by.get(k) ?? []), g.people])
  }
  const parts = [...by].map(([k, p]) => {
    const t = p.map(people)
    return `${p.length}x ${k} (${t.length > 1 ? `${t.slice(0, -1).join(', ')} i ${t[t.length - 1]}` : t[0]})`
  })
  if (day.note?.trim()) parts.push(day.note.trim())
  return parts.join('; ')
}

// ---- sumy ----
export const groupAmount = (day: Day) => round((day.groups ?? []).reduce((s, g) => s + g.amount, 0))

export function totals(days: Days, rates: Rates) {
  const count = { ...NO_RATES }, sum = { ...NO_RATES }
  let classes = 0, groups = 0
  for (const d of Object.values(days)) {
    for (const c of COLS) count[c] = round(count[c] + (d[c] ?? 0))
    classes += d.groups?.length ?? 0
    groups = round(groups + groupAmount(d))
  }
  for (const c of COLS) sum[c] = round(count[c] * rates[c])
  return {
    count, sum, classes, groups,
    total: round(COLS.reduce((s, c) => s + sum[c], groups)),
    units: round(COLS.reduce((s, c) => s + count[c], classes)),
  }
}

/** Terapie od najczęściej używanych; przy remisie kolejność z szablonu. */
export function byUsage(all: Record<string, Days>): Col[] {
  const used = { ...NO_RATES }
  for (const ym of Object.keys(all).sort().slice(-3)) for (const d of Object.values(all[ym])) for (const c of COLS) if (d[c]) used[c]++
  return [...COLS].sort((a, b) => used[b] - used[a])
}
