import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useNav } from './nav'
import { DayScreen } from './screens/DayScreen'
import { MonthScreen } from './screens/MonthScreen'
import { Onboarding } from './screens/Onboarding'
import { SettingsScreen } from './screens/SettingsScreen'
import { SummaryScreen } from './screens/SummaryScreen'
import { useDb } from './store'

export function App() {
  const db = useDb(), nav = useNav(), [, wake] = useState(0)
  // po powrocie do aplikacji następnego dnia "dziś" ma wskazywać właściwy dzień
  useEffect(() => {
    const f = () => wake(n => n + 1)
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [])
  return (
    <>
      <UpdateBar />
      {!db.ready ? <Onboarding />
        : nav.s === 'day' ? <DayScreen key={`${nav.ym}-${nav.d}`} ym={nav.ym} d={nav.d!} />
        : nav.s === 'settings' ? <SettingsScreen ym={nav.ym} />
        : nav.s === 'summary' ? <SummaryScreen ym={nav.ym} />
        : <MonthScreen ym={nav.ym} />}
    </>
  )
}

function UpdateBar() {
  const { needRefresh: [ready], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_, reg) {
      if (reg) document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}) })
    },
  })
  if (!ready) return null
  return <div className="update" role="status"><span>Jest nowa wersja aplikacji.</span><button onClick={() => updateServiceWorker(true)}>Odśwież</button></div>
}
