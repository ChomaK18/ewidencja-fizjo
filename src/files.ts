import { pad } from './logic'
import { type DB, update } from './store'

export function download(file: File) {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url; a.download = file.name
  document.body.append(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
export const canShare = (file: File) => !!navigator.canShare?.({ files: [file] })

/** Zapisuje kopię jako .txt, bo takie pliki Chrome pozwala od razu wysłać na Dysk albo mailem. */
export async function backup(db: DB) {
  const t = new Date(), day = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`
  const file = new File([JSON.stringify({ ...db, lastBackup: day })], `ewidencja-kopia-${day}.txt`, { type: 'text/plain' })
  if (canShare(file)) {
    try { await navigator.share({ files: [file], title: file.name }) }
    catch (e) { if ((e as Error).name === 'AbortError') return false; download(file) }
  } else download(file)
  update({ lastBackup: day })
  return true
}
