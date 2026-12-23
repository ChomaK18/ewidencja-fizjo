import { useRef, useState } from 'react'
import { byUsage, type Day, DOW, type Group, isEmpty, LABEL, lastDay, pad, split, totals, weekday, zl } from '../logic'
import { back, swap } from '../nav'
import { ratesFor, setDay, update, useDb } from '../store'
import { Header, NumInput, Stepper } from '../ui'

export function DayScreen({ ym, d }: { ym: string; d: number }) {
  const db = useDb(), day = db.days[ym]?.[d] ?? {}, rates = ratesFor(db, ym), groups = day.groups ?? []
  const [order] = useState(() => byUsage(db.days)) // kolejność nie skacze w trakcie wpisywania
  const [past, setPast] = useState<Day[]>([])
  const lastText = useRef('')

  /** Każda zmiana zapisuje się od razu. Pisanie w jednym polu to jeden krok cofania. */
  function change(next: Day, field = '') {
    if (!field || lastText.current !== field) setPast(p => [...p, day])
    lastText.current = field
    setDay(ym, d, next)
  }
  function undo() { lastText.current = ''; setDay(ym, d, past[past.length - 1]); setPast(p => p.slice(0, -1)) }
  function toggleNotWorking() {
    if (day.notWorking) change({ ...day, notWorking: undefined }, 'notWorking')
    else change({ notWorking: true, note: day.note }, 'notWorking')
  }

  function setGroup(i: number, g: Partial<Group>, field: string) { change({ ...day, groups: groups.map((o, k) => (k === i ? { ...o, ...g } : o)) }, field + i) }
  const setName = (i: number, name: string) => { setGroup(i, { name }, 'name'); if (name.trim()) update({ group: name.trim() }) }
  const setPeople = (i: number, v: number) => { const people = Math.round(v); if (people !== groups[i].people) setGroup(i, { people, amount: db.price[people] ?? 0 }, 'people') }
  const setAmount = (i: number, amount: number) => { setGroup(i, { amount }, 'amount'); if (amount) update(x => ({ price: { ...x.price, [groups[i].people]: amount } })) }

  const [y, m] = split(ym), sum = totals({ d: day }, rates).total
  const move = (by: number) => swap({ s: 'day', ym, d: d + by })
  return (
    <>
      <Header title={`${DOW[weekday(ym, d)]}, ${d}.${pad(m)}.${y}`} className="day-title">
        <button className="text" onClick={undo} disabled={!past.length}>Cofnij</button>
      </Header>
      <main className="with-footer">
        <button className={day.notWorking ? 'second wide' : 'second wide'}
          aria-pressed={!!day.notWorking} onClick={toggleNotWorking}>
          {day.notWorking ? '✓ Nie pracowałem' : 'Nie pracowałem'}
        </button>
        {day.notWorking ? <p className="hint">Ten dzień nie będzie traktowany jako dzień roboczy bez wpisu.</p> : <>
        <div className="card">
          {order.map(c => (
            <div className="line" key={c}>
              <span>{LABEL[c]}<small>{rates[c] ? zl(rates[c]) : 'brak stawki'}</small></span>
              <Stepper label={LABEL[c]} value={day[c] ?? 0} onChange={v => change({ ...day, [c]: v }, c)} />
            </div>
          ))}
        </div>

        <h2>Zajęcia grupowe</h2>
        {groups.map((g, i) => (
          <div className="card" key={i}>
            <div className="line"><span>Zajęcia {i + 1}</span><button className="text warn" onClick={() => change({ ...day, groups: groups.filter((_, k) => k !== i) })}>Usuń</button></div>
            <div className="line"><input aria-label="Nazwa zajęć" value={g.name} onChange={e => setName(i, e.target.value)} /></div>
            <div className="line"><span>Liczba osób</span><Stepper label="Liczba osób" value={g.people} onChange={v => setPeople(i, v)} /></div>
            <div className="line"><span>Kwota (zł)<small>zapamiętywana dla liczby osób</small></span>
              <NumInput className={g.amount ? 'short' : 'short bad'} label="Kwota za zajęcia" placeholder="kwota" value={g.amount} onChange={v => setAmount(i, v)} /></div>
          </div>
        ))}
        <button className="second wide" onClick={() => change({ ...day, groups: [...groups, { name: db.group, people: 5, amount: db.price[5] ?? 0 }] })}>+ Dodaj zajęcia grupowe</button>

        <h2>Uwagi</h2>
        <input aria-label="Uwagi" placeholder="np. L4, urlop" maxLength={300} value={day.note ?? ''} onChange={e => change({ ...day, note: e.target.value }, 'note')} />
        <div className="chips">{['L4', 'Urlop'].map(t => <button key={t} onClick={() => change({ ...day, note: t })}>{t}</button>)}</div>
        <p className="hint">Trafią do Excela, razem z liczbą zajęć i osób. Nie wpisuj tu danych pacjentów.</p>
        {!isEmpty(day) && <button className="text warn" onClick={() => change({})}>Wyczyść cały dzień</button>}
        </>}
      </main>
      <footer>
        <div className="between"><span>Ten dzień</span><b className="big">{zl(sum)}</b></div>
        <div className="buttons">
          <button className="second" onClick={() => move(-1)} disabled={d === 1} aria-label="Poprzedni dzień">‹</button>
          <button className="primary" onClick={back}>Gotowe</button>
          <button className="second" onClick={() => move(1)} disabled={d === lastDay(ym)} aria-label="Następny dzień">›</button>
        </div>
      </footer>
    </>
  )
}
