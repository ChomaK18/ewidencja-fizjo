import { type ReactNode, useState } from 'react'
import { num, round, show } from './logic'
import { back } from './nav'

export function Header({ title, children, className }: { title: string; children?: ReactNode; className?: string }) {
  return <header><button className="icon" onClick={back} aria-label="Wróć">‹</button><h1 className={className}>{title}</h1>{children}</header>
}

type NumProps = { label: string; value: number; onChange: (v: number) => void; className?: string; placeholder?: string }

/** Pole na liczbę z przecinkiem; w trakcie pisania pokazuje dokładnie to, co wpisano. */
export function NumInput({ label, value, onChange, className, placeholder = '0' }: NumProps) {
  const [draft, setDraft] = useState<string | null>(null)
  // gdy wartość zmieni się z zewnątrz (np. nowa liczba osób), szkic przestaje obowiązywać
  const text = draft !== null && num(draft) === value ? draft : show(value)
  return <input className={className} inputMode="decimal" aria-label={label} placeholder={placeholder} value={text}
    onChange={e => { setDraft(e.target.value); onChange(num(e.target.value)) }} onBlur={() => setDraft(null)} />
}

export function Stepper({ label, value, onChange }: NumProps) {
  return (
    <div className="stepper">
      <button onClick={() => onChange(round(Math.max(0, value - 1)))} disabled={!value} aria-label={`${label}: mniej`}>−</button>
      <NumInput label={label} value={value} onChange={onChange} />
      <button onClick={() => onChange(round(value + 1))} aria-label={`${label}: więcej`}>+</button>
    </div>
  )
}

export function Field({ label, hint, ...p }: { label: string; hint?: string } & React.ComponentProps<'input'>) {
  return <label className="field">{label}<input autoComplete="off" {...p} />{hint && <small>{hint}</small>}</label>
}
export { mailOk, mailRecipients } from './logic'
