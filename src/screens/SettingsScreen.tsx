import { useState } from 'react'
import { backup } from '../files'
import { monthName, type Rates } from '../logic'
import { back } from '../nav'
import { ratesFor, update, useDb } from '../store'
import { Field, Header, mailOk } from '../ui'
import { InstallButton } from './InstallButton'
import { RatesCard } from './Rates'
import { RestoreButton } from './RestoreButton'

export function SettingsScreen({ ym }: { ym: string }) {
  const db = useDb(), [saved, setSaved] = useState(false)
  const later = Object.keys(db.rates).filter(k => k > ym).sort()[0]
  return (
    <>
      <Header title="Ustawienia" />
      <main>
        <Field label="Imię i nazwisko" hint="Trafi do Excela." value={db.name} onChange={e => update({ name: e.target.value })} />
        <Field label="Adresy e-mail odbiorców" inputMode="email" value={db.email}
          className={mailOk(db.email.trim()) ? '' : 'bad'}
          hint="Możesz podać kilka, oddzielając je przecinkiem."
          onChange={e => update({ email: e.target.value })} />

        <h2>Stawki od: {monthName(ym)}</h2>
        <RatesCard rates={ratesFor(db, ym)} onChange={(r: Rates) => update(x => ({ rates: { ...x.rates, [ym]: r } }))} />
        <p className="hint">Wcześniejsze miesiące zachowują stare stawki.{later && ` Od: ${monthName(later)} obowiązują już osobno ustawione stawki.`}</p>

        <h2>Kopia zapasowa</h2>
        <p>Dane są tylko w tym telefonie. Kopia pozwoli je odzyskać po zmianie telefonu lub wyczyszczeniu przeglądarki.</p>
        <button className="second wide" onClick={async () => setSaved(await backup(db))}>Zapisz kopię</button>
        <p className="hint" role="status">{saved ? 'Kopia zapisana. ' : ''}Ostatnia kopia: {db.lastBackup ?? 'jeszcze nie było'}. Plik zawiera Twoje nazwisko, stawki i uwagi, więc trzymaj go w bezpiecznym miejscu.</p>
        <RestoreButton label="Wczytaj kopię" replaces />
        <InstallButton />
        <button className="primary wide" onClick={back}>Gotowe</button>
      </main>
    </>
  )
}
