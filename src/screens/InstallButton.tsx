import { useSyncExternalStore } from 'react'

type InstallEvent = Event & { prompt: () => Promise<unknown> }
let event: InstallEvent | null = null
const listeners = new Set<() => void>()
const set = (e: InstallEvent | null) => { event = e; listeners.forEach(f => f()) }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); set(e as InstallEvent) })
addEventListener('appinstalled', () => set(null))

/** Widoczny tylko wtedy, gdy przeglądarka pozwala zainstalować aplikację. */
export function InstallButton() {
  const e = useSyncExternalStore(f => { listeners.add(f); return () => listeners.delete(f) }, () => event)
  if (!e) return null
  return <button className="second wide" onClick={() => { e.prompt(); set(null) }}>Zainstaluj na telefonie</button>
}
