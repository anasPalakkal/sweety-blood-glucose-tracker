import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { buildChartData, buildValueAxis } from '../utils/chartData.js'
import { formatDate, formatRange } from '../utils/dates.js'
import { SLOT_LABELS } from '../utils/slots.js'

const SLOT_COLORS = {
  MORNING_FASTING: '#0072b2',
  AFTER_BREAKFAST: '#e69f00',
  AFTER_LUNCH: '#009e73',
  AFTER_DINNER: '#cc79a7',
}

const AXIS_TICK = { fontSize: 12, fill: '#5b6b79' }
const TOOLTIP_STYLE = { borderRadius: 8, border: '1px solid #dde4ea', fontSize: 13 }

function ReadingsChart({ range, readings }) {
  const { domain, ticks } = buildValueAxis(readings)

  return (
    <div className="chart-wrapper">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={buildChartData(range, readings)} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="#e6ebf0" vertical={false} />
          <XAxis
            dataKey="day"
            tickFormatter={(day) => Number(day.slice(8))}
            interval="preserveStartEnd"
            minTickGap={12}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={{ stroke: '#dde4ea' }}
          />
          <YAxis domain={domain} ticks={ticks} width={36} tick={AXIS_TICK} tickLine={false} axisLine={false} />
          <Tooltip labelFormatter={formatDate} formatter={(value) => `${value} mg/dl`} contentStyle={TOOLTIP_STYLE} />
          <Legend iconType="circle" iconSize={8} formatter={(name) => <span className="chart-legend-label">{name}</span>} />
          {Object.entries(SLOT_LABELS).map(([slot, label]) => (
            <Line
              key={slot}
              type="linear"
              dataKey={slot}
              name={label}
              stroke={SLOT_COLORS[slot]}
              strokeWidth={2}
              dot={{ r: 3 }}
              connectNulls={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function MonthlyChart({ range, readings }) {
  return (
    <section className="panel" aria-label="Monthly readings chart">
      <h2>Readings this month</h2>
      <p className="report-range">{formatRange(range)} · values in mg/dl</p>
      {readings.length === 0 ? (
        <p className="report-empty">No readings recorded for this month yet.</p>
      ) : (
        <ReadingsChart range={range} readings={readings} />
      )}
    </section>
  )
}