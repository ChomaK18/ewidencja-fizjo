import { useSyncExternalStore } from 'react'
import { ymOf } from './logic'

/** Ekran trzymamy w historii przeglądarki, dzięki czemu działa przycisk Wstecz w telefonie. */
export type Nav = { s: 'month' | 'day' | 'settings' | 'summary'; ym: string; d?: number }
const listeners = new Set<() => void>()
const notify = () => listeners.forEach(f => f())
const scrolls = new Map<Nav['s'], number>()
if (!history.state?.s) history.replaceState({ s: 'month', ym: ymOf(new Date()) } satisfies Nav, '')
const current = () => history.state as Nav
let shown = current()
addEventListener('popstate', () => { shown = current(); notify(); scrollTo(0, scrolls.get(shown.s) ?? 0) })

export function go(n: Nav) { scrolls.set(shown.s, scrollY); history.pushState(n, ''); shown = n; notify(); scrollTo(0, 0) }
export function swap(n: Nav) { history.replaceState(n, ''); shown = n; notify(); scrollTo(0, 0) }
export const back = () => history.back()
export const useNav = () => useSyncExternalStore(f => { listeners.add(f); return () => listeners.delete(f) }, () => shown)
