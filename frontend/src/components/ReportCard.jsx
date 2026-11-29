import { formatRange } from '../utils/dates.js'

function Stat({ label, value, unit }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {value}
        {unit && <span> {unit}</span>}
      </dd>
    </div>
  )
}

export default function ReportCard({ title, range, summary }) {
  return (
    <section className="panel" aria-label={title}>
      <h2>{title}</h2>
      <p className="report-range">{formatRange(range)}</p>
      {summary.count === 0 ? (
        <p className="report-empty">No readings recorded for this period yet.</p>
      ) : (
        <dl className="report-stats">
          <Stat label="Highest" value={summary.highest} unit="mg/dl" />
          <Stat label="Lowest" value={summary.lowest} unit="mg/dl" />
          <Stat label="Average" value={summary.average.toFixed(1)} unit="mg/dl" />
          <Stat label="Readings" value={summary.count} />
        </dl>
      )}
    </section>
  )
}