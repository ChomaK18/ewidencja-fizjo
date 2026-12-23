import { describe, expect, it } from 'vitest'
import { byUsage, type Days, holidays, mailOk, mailRecipients, missingDays, notes, num, people, round, type Rates, shiftMonth, totals } from './logic'
import { buildXlsx, xlsxName } from './xlsx'

const rates: Rates = { B: 10, C: 20, D: 30, E: 40, F: 50, H: 60 }
const g = (people: number, amount: number, name = 'joga') => ({ name, people, amount })
const days: Days = { 1: { B: 1.5, note: '$& <uwaga> & "test"' }, 2: { C: 2, D: 1, E: 1, H: 1 }, 31: { F: 2, groups: [g(3, 7), g(5, 8)] } }

describe('sumy i teksty', () => {
  it('liczy kwoty, także z 31. dnia', () => {
    const t = totals(days, rates)
    expect([t.total, t.groups, t.classes, t.units]).toEqual([300, 15, 2, 10.5])
  })
  it('odmienia osoby i łączy zajęcia', () => {
    expect([1, 2, 5, 12, 22, 25].map(people)).toEqual(['1 osoba', '2 osoby', '5 osób', '12 osób', '22 osoby', '25 osób'])
    expect(notes({ groups: [g(3, 1), g(5, 1), g(1, 1, 'pilates')], note: 'L4' })).toBe('2x joga (3 osoby i 5 osób); 1x pilates (1 osoba); L4')
  })
  it('czyta liczby z przecinkiem', () => expect(['1,5', '1 000', '', '-3', 'x'].map(num)).toEqual([1.5, 1000, 0, 0, 0]))
  it('sprawdza jeden lub kilka adresów e-mail', () => {
    expect(mailRecipients('jan@example.pl, anna@example.pl; ona@example.pl')).toEqual(['jan@example.pl', 'anna@example.pl', 'ona@example.pl'])
    expect([mailOk(''), mailOk('jan@example.pl, anna@example.pl'), mailOk('jan@example.pl, zly')]).toEqual([true, true, false])
  })
  it('odrzuca liczby poza rozsądnym zakresem', () => {
    expect([round(Infinity), round(NaN), round(1_000_000_001), num('1e20')]).toEqual([0, 0, 0, 0])
  })
  it('ustawia najczęstsze terapie na początku', () => expect(byUsage({ '2026-01': days, '2026-02': { 1: { H: 1 } } })[0]).toBe('H'))
})

describe('kalendarz', () => {
  it('zna święta ruchome', () => {
    const h = holidays(2026) // Wielkanoc 5.04, Boże Ciało 4.06
    for (const d of ['04-05', '04-06', '05-24', '06-04', '12-24']) expect(h).toContain(d)
    expect(holidays(2024)).toContain('04-01')
    expect(holidays(2024)).not.toContain('12-24')
  })
  it('wskazuje dni robocze bez wpisu tylko do dziś', () => {
    expect(missingDays('2026-11', { 2: { B: 1 }, 3: { note: 'L4' } }, new Date(2026, 10, 12))).toEqual([4, 5, 6, 9, 10, 12])
    expect(missingDays('2026-11', { 2: { B: 1 }, 4: { notWorking: true } }, new Date(2026, 10, 12))).not.toContain(4)
    expect(missingDays('2026-12', {}, new Date(2026, 10, 12))).toEqual([])
    expect(missingDays('2026-10', {}, new Date(2026, 10, 12))).toHaveLength(22)
  })
  it('przechodzi przez granicę roku', () => expect([shiftMonth('2026-12', 1), shiftMonth('2026-01', -1)]).toEqual(['2027-01', '2025-12']))
})

describe('plik Excela', () => {
  const text = new TextDecoder().decode(buildXlsx({ ym: '2026-12', name: 'Test <&>', days, rates }))
  it('wstawia wartości, stawki i sumy', () => {
    for (const s of ['<c r="B5" s="9"><v>1.5</v></c>', '<c r="G35" s="10"><v>15</v></c>', '<v>10</v></c><c r="C37"', 'SUM(G5:G35)</f><v>15</v>', 'I38</f><v>300</v>', 'name="12.2026"', 'grudzień 2026']) expect(text).toContain(s)
  })
  it('zabezpiecza znaki specjalne i nie zostawia znaczników', () => {
    expect(text).toContain('Test &lt;&amp;&gt;'); expect(text).toContain('$&amp; &lt;uwaga&gt; &amp; &quot;test&quot;')
    expect(text).not.toContain('@@')
  })
  it('nazywa plik bez polskich znaków', () => expect(xlsxName('Żaneta Łącka', '2026-12')).toBe('EWIDENCJA GODZIN_Zaneta_Lacka.12.2026.xlsx'))
})
