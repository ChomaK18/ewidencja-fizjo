import { beforeAll, describe, expect, it, vi } from 'vitest'

let S: typeof import('./store')
beforeAll(async () => {
  const mem = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v) })
  vi.stubGlobal('addEventListener', () => {})
  S = await import('./store')
})

describe('zapis i kopia', () => {
  it('odtwarza dane z kopii bez zmian', () => {
    const db = { ...S.emptyDb(), ready: true, name: 'Test', days: { '2026-12': { 3: { B: 1.5, groups: [{ name: 'joga', people: 3, amount: 9 }], note: 'x' } } } }
    expect(S.parseDb(JSON.stringify(db))).toEqual(db)
  })
  it('odrzuca obce pliki i błędne wartości', () => {
    for (const t of ['', 'abc', '[]', '{"a":1}']) expect(() => S.parseDb(t)).toThrow('kopia')
    const db = S.parseDb(JSON.stringify({ ...S.emptyDb(), days: { '2026-02': { 30: { B: 1 }, 1: { B: 'x', C: -1, note: 5 }, 2: { H: 2, B: 1e20 } }, zly: { 1: { B: 1 } } } }))
    expect(db.days).toEqual({ '2026-02': { 2: { H: 2 } } })
  })
  it('zachowuje oznaczenie dnia bez pracy', () => {
    const db = S.parseDb(JSON.stringify({ ...S.emptyDb(), days: { '2026-12': { 3: { notWorking: true } } } }))
    expect(db.days['2026-12']?.[3]).toEqual({ notWorking: true })
  })
  it('stosuje stawki od wybranego miesiąca', () => {
    const r = (B: number) => ({ B, C: 0, D: 0, E: 0, F: 0, H: 0 })
    const db = { ...S.emptyDb(), rates: { '0000-00': r(1), '2026-05': r(2) } }
    expect(['2026-04', '2026-05', '2027-01'].map(m => S.ratesFor(db, m).B)).toEqual([1, 2, 2])
  })
  it('usuwa pusty dzień', () => {
    S.setDay('2026-12', 1, { B: 1 }); expect(S.getDb().days['2026-12']).toEqual({ 1: { B: 1 } })
    S.setDay('2026-12', 1, { B: 0, groups: [] }); expect(S.getDb().days['2026-12']).toEqual({})
  })
})
