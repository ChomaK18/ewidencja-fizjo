import { useSyncExternalStore } from 'react'
import { COLS, type Day, type Days, isEmpty, lastDay, NO_RATES, type Rates, round } from './logic'

export interface DB {
  v: 1
  ready: boolean                     // zakończone pierwsze uruchomienie
  name: string
  email: string
  group: string                      // ostatnio użyta nazwa zajęć grupowych
  rates: Record<string, Rates>       // stawki obowiązujące od miesiąca "RRRR-MM"
  price: Record<string, number>      // ostatnia kwota za zajęcia dla danej liczby osób
  days: Record<string, Days>
  lastBackup?: string
}
export const emptyDb = (): DB => ({ v: 1, ready: false, name: '', email: '', group: 'zdrowy kręgosłup', rates: { '0000-00': { ...NO_RATES } }, price: {}, days: {} })

export const ratesFor = (db: DB, ym: string) => db.rates[Object.keys(db.rates).filter(k => k <= ym).sort().pop()!] ?? NO_RATES

/** Czyta zapis lub kopię zapasową. Przepuszcza tylko znane pola o poprawnych wartościach. */
export function parseDb(text: string): DB {
  const bad = () => new Error('To nie jest kopia z tej aplikacji.')
  const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {})
  const n = (v: unknown) => (typeof v === 'number' && isFinite(v) && v > 0 ? round(v) : 0)
  const s = (v: unknown) => (typeof v === 'string' ? v.slice(0, 500) : '')
  let raw: Record<string, unknown>
  try { raw = obj(JSON.parse(text)) } catch { throw bad() }
  if (raw.v !== 1 || !raw.days || !raw.rates) throw bad()
  const db = emptyDb()
  db.ready = raw.ready === true
  db.name = s(raw.name); db.email = s(raw.email); db.group = s(raw.group) || db.group
  if (raw.lastBackup) db.lastBackup = s(raw.lastBackup)
  for (const [ym, r] of Object.entries(obj(raw.rates))) if (/^\d{4}-\d{2}$/.test(ym)) db.rates[ym] = Object.fromEntries(COLS.map(c => [c, n(obj(r)[c])])) as Rates
  for (const [k, v] of Object.entries(obj(raw.price))) if (/^\d+$/.test(k) && n(v)) db.price[k] = n(v)
  for (const [ym, month] of Object.entries(obj(raw.days))) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) continue
    const out: Days = {}
    for (const [d, v] of Object.entries(obj(month))) {
      if (!/^[1-9]\d?$/.test(d) || Number(d) > lastDay(ym)) continue
      const src = obj(v), day: Day = {}
      if (src.notWorking === true) day.notWorking = true
      for (const c of COLS) if (n(src[c])) day[c] = n(src[c])
      if (Array.isArray(src.groups) && src.groups.length) day.groups = src.groups.map(g => ({ name: s(obj(g).name), people: Math.round(n(obj(g).people)), amount: n(obj(g).amount) }))
      if (s(src.note)) day.note = s(src.note)
      if (!isEmpty(day)) out[d] = day
    }
    db.days[ym] = out
  }
  return db
}

const KEY = 'ewidencja-fizjo'
const listeners = new Set<() => void>()
function read(): DB {
  try {
    const text = localStorage.getItem(KEY)
    if (!text) return emptyDb()
    try { return parseDb(text) } catch {
      try { localStorage.setItem(KEY + '-uszkodzone', text) } catch {}
      return emptyDb()
    }
  } catch {
    return emptyDb()
  }
}
let db = read()
addEventListener('storage', e => { if (e.key === KEY) { db = read(); listeners.forEach(f => f()) } })

export const getDb = () => db
export function update(change: Partial<DB> | ((db: DB) => Partial<DB>)) {
  db = { ...db, ...(typeof change === 'function' ? change(db) : change) }
  try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { alert('Nie udało się zapisać danych: brak miejsca w pamięci przeglądarki.') }
  listeners.forEach(f => f())
}
export function setDay(ym: string, d: number, day: Day) {
  update(db => {
    const month = { ...db.days[ym] }
    if (isEmpty(day)) delete month[d]; else month[d] = day
    return { days: { ...db.days, [ym]: month } }
  })
}
export const useDb = () => useSyncExternalStore(f => { listeners.add(f); return () => listeners.delete(f) }, getDb)
