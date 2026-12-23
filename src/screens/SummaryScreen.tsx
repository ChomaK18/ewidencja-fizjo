import { useState } from 'react'
import { backup, canShare, download } from '../files'
import { COLS, LABEL, missingDays, monthName, show, totals, ymOf, zl } from '../logic'
import { go } from '../nav'
import { ratesFor, useDb } from '../store'
import { Header, mailOk, mailRecipients } from '../ui'
import { buildXlsx, xlsxName } from '../xlsx'

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

export function SummaryScreen({ ym }: { ym: string }) {
  const db = useDb(), days = db.days[ym] ?? {}, rates = ratesFor(db, ym), t = totals(days, rates)
  const [file, setFile] = useState<File | null>(null), [error, setError] = useState('')
  const missing = missingDays(ym, days), name = db.name.trim(), email = db.email.trim()
  const badGroups = Object.keys(days).map(Number).filter(d => days[d].groups?.some(g => !g.amount || !g.people))
  const noRate = COLS.filter(c => t.count[c] && !rates[c])
  const empty = !Object.keys(days).length
  const blocked = empty || !!badGroups.length || !!noRate.length || !name
  const openDay = (d: number) => go({ s: 'day', ym, d }), openSettings = () => go({ s: 'settings', ym })

  function generate() {
    try {
      const f = new File([buildXlsx({ ym, name, days, rates })], xlsxName(name, ym), { type: XLSX })
      download(f); setFile(f); setError(''); scrollTo(0, 0)
    } catch (e) { setError(`Nie udało się utworzyć pliku: ${(e as Error).message}`) }
  }

  if (file) {
    const recipients = mailRecipients(email)
    const mail = `mailto:${recipients.join(',')}?subject=${encodeURIComponent(`Ewidencja godzin – ${monthName(ym)}`)}`
      + `&body=${encodeURIComponent(`Dzień dobry,\r\n\r\nw załączniku przesyłam ewidencję godzin za ${monthName(ym)}.\r\n\r\nPozdrawiam\r\n${name}`)}`
    const emailReady = !!recipients.length && mailOk(email)
    return (
      <>
        <Header title="Excel gotowy" />
        <main>
          <p>Zapisano w folderze Pobrane:<br /><b>{file.name}</b></p>
          <ol><li>Otwórz pocztę. Temat i treść będą już wpisane.</li><li>Dołącz plik spinaczem i wyślij ze swojego konta.</li></ol>
          {emailReady
            ? <a className="primary wide" href={mail}>Otwórz pocztę</a>
            : <>
              <p>Nie dodano poprawnych adresów odbiorców.</p>
              <button className="primary wide" onClick={openSettings}>Podaj adresy e-mail</button>
            </>}
          {/* Chrome nie udostępnia dziś plików .xlsx; przycisk pojawi się tam, gdzie to możliwe */}
          {canShare(file) && <button className="second wide" onClick={() => navigator.share({ files: [file] }).catch(() => {})}>Udostępnij plik</button>}
          <button className="second wide" onClick={() => download(file)}>Pobierz jeszcze raz</button>
          <p className="hint">Możesz też otworzyć aplikację Pliki, przytrzymać plik i wybrać Udostępnij.</p>
          <h2>Kopia zapasowa</h2>
          <p className="hint">Koniec miesiąca to dobry moment na kopię. Ostatnia: {db.lastBackup ?? 'jeszcze nie było'}.</p>
          <button className="second wide" onClick={() => backup(db)}>Zapisz kopię</button>
        </main>
      </>
    )
  }
  return (
    <>
      <Header title={`Rozliczenie: ${monthName(ym)}`} />
      <main className="with-footer">
        {empty ? <p>W tym miesiącu nie ma jeszcze wpisów.</p> : (
          <div className="card">
            {COLS.filter(c => t.count[c]).map(c => <div className="line" key={c}><span>{LABEL[c]}<small>{show(t.count[c])} × {zl(rates[c])}</small></span><b>{zl(t.sum[c])}</b></div>)}
            {t.classes > 0 && <div className="line"><span>Zajęcia grupowe<small>liczba zajęć: {t.classes}</small></span><b>{zl(t.groups)}</b></div>}
          </div>
        )}
        {(badGroups.length > 0 || noRate.length > 0 || !name) && <>
          <h2 className="error">Do uzupełnienia</h2>
          <div className="chips">
            {badGroups.map(d => <button key={d} onClick={() => openDay(d)}>Dzień {d}: osoby i kwota zajęć</button>)}
            {noRate.map(c => <button key={c} onClick={openSettings}>Stawka: {LABEL[c]}</button>)}
            {!name && <button onClick={openSettings}>Imię i nazwisko</button>}
          </div>
        </>}
        {missing.length > 0 && !empty && <>
          <h2>Dni robocze bez wpisu</h2>
          <p className="hint">Jeśli nie było wtedy pracy, nic nie rób. Dotknij dnia, aby coś dopisać.</p>
          <div className="chips">{missing.map(d => <button key={d} onClick={() => openDay(d)} aria-label={`Dzień ${d}`}>{d}</button>)}</div>
        </>}
        {!empty && ym === ymOf(new Date()) && <p className="hint">Ten miesiąc jeszcze trwa. Plik możesz wygenerować ponownie w każdej chwili.</p>}
        {error && <p className="error" role="alert">{error}</p>}
      </main>
      <footer>
        <div className="between"><span>Suma ogółem</span><b className="big">{zl(t.total)}</b></div>
        <div className="buttons"><button className="primary" disabled={blocked} onClick={generate}>Generuj Excela</button></div>
      </footer>
    </>
  )
}
