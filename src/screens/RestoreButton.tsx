import { useState } from 'react'
import { type DB, parseDb, update } from '../store'

/** Wczytuje kopię; zanim cokolwiek nadpisze, pokazuje jej zawartość. */
export function RestoreButton({ label, replaces }: { label: string; replaces: boolean }) {
  const [found, setFound] = useState<DB | null>(null), [error, setError] = useState('')
  async function read(file?: File) {
    setError(''); setFound(null)
    if (!file) return
    try { setFound(parseDb(await file.text())) } catch (e) { setError((e as Error).message) }
  }
  const entries = found ? Object.values(found.days).reduce((s, m) => s + Object.keys(m).length, 0) : 0
  return (
    <>
      <label className="second wide file">{label}<input type="file" accept=".txt,.json,text/plain,application/json" onChange={e => { read(e.target.files?.[0]); e.target.value = '' }} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      {found && (
        <div className="card pad" role="alert">
          <p>Kopia: <b>{found.name || 'bez nazwiska'}</b>{found.lastBackup && `, z dnia ${found.lastBackup}`}. Dni z wpisami: {entries}.</p>
          {replaces && <p className="error">Zastąpi wszystkie obecne dane w tej aplikacji.</p>}
          <div className="buttons">
            <button className="second" onClick={() => setFound(null)}>Anuluj</button>
            <button className="primary" onClick={() => { update({ ...found, lastBackup: found.lastBackup }); setFound(null) }}>Wczytaj</button>
          </div>
        </div>
      )}
    </>
  )
}
