import template from './template.json'
import { COLS, type Days, groupAmount, MONTHS, notes, pad, type Rates, split, totals } from './logic'

const SHEET = 'xl/worksheets/sheet1.xml', STRINGS = 'xl/sharedStrings.xml', BOOK = 'xl/workbook.xml'

const esc = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Wypełnia szablon, podmieniając same wartości komórek, więc formatowanie i formuły zostają nietknięte. */
export function buildXlsx({ ym, name, days, rates }: { ym: string; name: string; days: Days; rates: Rates }) {
  const [y, m] = split(ym)
  const p: Record<string, string> = { ...template }
  let x = p[SHEET]
  const replace = (ref: string, re: RegExp, fn: (...a: string[]) => string) => {
    if (!re.test(x)) throw new Error(`szablon nie zawiera komórki ${ref}`)
    x = x.replace(re, fn)
  }
  const set = (ref: string, v: number, type?: 's') => replace(ref, new RegExp(`<c r="${ref}"( s="\\d+")?[^>]*?(?:/>|>.*?</c>)`),
    (_, s) => `<c r="${ref}"${s ?? ''}${type ? ` t="${type}"` : ''}><v>${v}</v></c>`)
  // wynik formuły zapisujemy w pliku, żeby podgląd w poczcie też pokazywał kwoty
  const cached = (ref: string, v: number) => replace(ref, new RegExp(`(<c r="${ref}"[^>]*>(?:<f[^>]*/>|<f.*?</f>))<v>.*?</v>`), (_, f) => `${f}<v>${v}</v>`)

  const strings = p[STRINGS].replace('@@MONTH@@', () => `${MONTHS[m - 1]} ${y}`).replace('@@NAME@@', () => esc(name))
  let next = (strings.match(/<si>/g) ?? []).length, extra = ''
  for (const [d, day] of Object.entries(days)) {
    const row = 4 + Number(d)
    for (const c of COLS) if (day[c]) set(c + row, day[c]!)
    if (day.groups?.length) set('G' + row, groupAmount(day))
    const note = notes(day)
    if (note) { extra += `<si><t xml:space="preserve">${esc(note)}</t></si>`; set('I' + row, next++, 's') }
  }
  p[STRINGS] = strings.replace('</sst>', () => extra + '</sst>').replace(/ count="\d+" uniqueCount="\d+"/, '')

  const t = totals(days, rates)
  for (const c of COLS) { set(c + 37, rates[c]); cached(c + 36, t.count[c]); cached(c + 38, t.sum[c]) }
  set('G36', t.classes)
  cached('G38', t.groups); cached('J36', t.units); cached('J39', t.total)
  p[SHEET] = x
  p[BOOK] = p[BOOK].replace('@@SHEET@@', `${pad(m)}.${y}`)
  return zip(p)
}

export function xlsxName(name: string, ym: string) {
  const [y, m] = split(ym)
  const n = name.trim().replace(/ł/g, 'l').replace(/Ł/g, 'L').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9-]+/g, '_')
  return `EWIDENCJA GODZIN_${n}.${pad(m)}.${y}.xlsx`
}

// ---- ZIP bez kompresji (.xlsx to zwykły ZIP, a plik ma ok. 120 kB) ----
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
function crc32(b: Uint8Array) { let c = ~0; for (const v of b) c = CRC[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0 }

/** [rozmiar w bajtach, wartość] zapisane jako little-endian */
function bytes(...f: [2 | 4, number][]) {
  const b = new Uint8Array(f.reduce((s, [n]) => s + n, 0)), v = new DataView(b.buffer)
  let i = 0
  for (const [n, x] of f) { if (n === 2) v.setUint16(i, x, true); else v.setUint32(i, x, true); i += n }
  return b
}
function zip(parts: Record<string, string>) {
  const enc = new TextEncoder(), body: Uint8Array[] = [], dir: Uint8Array[] = []
  const size = (a: Uint8Array[]) => a.reduce((s, b) => s + b.length, 0)
  const names = Object.keys(parts).sort((a, b) => Number(b === '[Content_Types].xml') - Number(a === '[Content_Types].xml'))
  for (const name of names) {
    const n = enc.encode(name), data = enc.encode(parts[name]), at = size(body)
    const common: [2 | 4, number][] = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, crc32(data)], [4, data.length], [4, data.length], [2, n.length], [2, 0]]
    body.push(bytes([4, 0x04034b50], ...common), n, data)
    dir.push(bytes([4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]), n)
  }
  const all = [...body, ...dir, bytes([4, 0x06054b50], [2, 0], [2, 0], [2, names.length], [2, names.length], [4, size(dir)], [4, size(body)], [2, 0])]
  const out = new Uint8Array(size(all))
  let i = 0
  for (const a of all) { out.set(a, i); i += a.length }
  return out
}
