import { useState } from 'react'
import { COLS } from '../logic'
import { update, useDb } from '../store'
import { Field, mailOk } from '../ui'
import { InstallButton } from './InstallButton'
import { RatesCard } from './Rates'
import { RestoreButton } from './RestoreButton'

export function Onboarding() {
  const db = useDb(), [step, setStep] = useState(1)
  const rates = db.rates['0000-00']
  const ok = step === 1 ? !!db.name.trim() : step === 2 ? mailOk(db.email.trim()) : COLS.some(c => rates[c])
  function next(e: React.FormEvent) {
    e.preventDefault()
    if (!ok) return
    if (step < 3) { setStep(step + 1); scrollTo(0, 0) }
    else update({ ready: true, name: db.name.trim(), email: db.email.trim() })
  }
  return (
    <main>
      <form onSubmit={next}>
        <p className="hint">Krok {step} z 3</p>
        {step === 1 && <>
          <h1>Ewidencja godzin</h1>
          <p>Wpisuj terapie dzień po dniu, a na koniec miesiąca aplikacja wypełni za Ciebie Excela.</p>
          <Field label="Imię i nazwisko" hint="Trafi do Excela." autoComplete="name" value={db.name} onChange={e => update({ name: e.target.value })} />
          <p className="hint">Wszystko zostaje w tym telefonie. Aplikacja nigdzie nie wysyła Twoich danych.</p>
        </>}
        {step === 2 && <>
          <h1>Gdzie wysyłasz ewidencję?</h1>
          <Field label="Adres e-mail odbiorcy" type="email" inputMode="email" value={db.email} onChange={e => update({ email: e.target.value })} hint="Podpowiemy go przy wysyłaniu." />
        </>}
        {step === 3 && <>
          <h1>Twoje stawki (zł)</h1>
          <p>Zostaw puste to, czego nie wykonujesz. Stawki zmienisz później w ustawieniach.</p>
          <RatesCard rates={rates} onChange={r => update({ rates: { '0000-00': r } })} />
        </>}
        <div className="buttons">
          {step > 1 && <button type="button" className="second" onClick={() => setStep(step - 1)}>Wstecz</button>}
          <button className="primary" disabled={!ok}>{step < 3 ? 'Dalej' : 'Zaczynamy'}</button>
        </div>
      </form>
      {step === 1 && <div className="below"><RestoreButton label="Mam kopię zapasową" replaces={false} /><InstallButton /></div>}
    </main>
  )
}
