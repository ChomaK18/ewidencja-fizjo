import { COLS, LABEL, type Rates } from '../logic'
import { NumInput } from '../ui'

export function RatesCard({ rates, onChange }: { rates: Rates; onChange: (r: Rates) => void }) {
  return <div className="card">{COLS.map(c => (
    <div className="line" key={c}><span>{LABEL[c]}</span>
      <NumInput className="short" label={`Stawka: ${LABEL[c]}`} value={rates[c]} onChange={v => onChange({ ...rates, [c]: v })} /></div>
  ))}</div>
}
