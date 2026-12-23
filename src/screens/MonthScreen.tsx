import { useEffect, useRef } from 'react'
import { COLS, type Day, DOW, LABEL, lastDay, monthName, notes, shiftMonth, show, totals, weekday, ymOf, zl } from '../logic'
import { go, swap } from '../nav'
import { ratesFor, useDb } from '../store'

export function MonthScreen({ ym }: { ym: string }) {
  const db = useDb(), days = db.days[ym] ?? {}, rates = ratesFor(db, ym), t = totals(days, rates)
  const now = new Date(), thisMonth = ymOf(now), today = ym === thisMonth ? now.getDate() : 0
  const row = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (!scrollY) row.current?.scrollIntoView({ block: 'center' }) }, [ym])

  return (
    <>
      <header>
        <button className="icon" onClick={() => swap({ s: 'month', ym: shiftMonth(ym, -1) })} aria-label="Poprzedni miesiąc">‹</button>
        <h1 className="center month-title">{monthName(ym)}</h1>
        <button className="icon" onClick={() => swap({ s: 'month', ym: shiftMonth(ym, 1) })} aria-label="Następny miesiąc">›</button>
        <button className="icon" onClick={() => go({ s: 'settings', ym })} aria-label="Ustawienia">⚙</button>
      </header>
      <main className="month">
        {Array.from({ length: lastDay(ym) }, (_, i) => i + 1).map(d => {
          const w = weekday(ym, d), text = describe(days[d]), sum = days[d] ? totals({ d: days[d] }, rates).total : 0
          return (
            <button key={d} ref={d === today ? row : undefined} onClick={() => go({ s: 'day', ym, d })}
              className={`day${w % 6 ? '' : ' off'}${d === today ? ' today' : ''}`}>
              <span className="num">{d}<small>{d === today ? 'dziś' : DOW[w]}</small></span>
              <span className={text ? 'what' : 'what empty'}>{text || 'brak wpisów'}</span>
              {sum > 0 && <b>{zl(sum)}</b>}
            </button>
          )
        })}
      </main>
      <footer>
        <div className="between"><span>Razem: {show(t.units) || 0}</span><b className="big">{zl(t.total)}</b></div>
        <div className="buttons">
          <button className="primary" onClick={() => go({ s: 'day', ym: thisMonth, d: now.getDate() })}>+ Dodaj na dziś</button>
          <button className="second" onClick={() => go({ s: 'summary', ym })}>Rozlicz miesiąc</button>
        </div>
      </footer>
    </>
  )
}

function describe(day?: Day) {
  if (!day) return ''
  if (day.notWorking) return 'Nie pracowałem'
  return [...COLS.filter(c => day[c]).map(c => `${show(day[c])}× ${LABEL[c]}`), notes(day)].filter(Boolean).join(', ')
}
