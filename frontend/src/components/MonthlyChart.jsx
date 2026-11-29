import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { buildChartData } from '../utils/chartData.js'
import { formatDate, formatRange } from '../utils/dates.js'
import { SLOT_LABELS } from '../utils/slots.js'

const SLOT_COLORS = {
  MORNING_FASTING: '#0072b2',
  AFTER_BREAKFAST: '#e69f00',
  AFTER_LUNCH: '#009e73',
  AFTER_DINNER: '#cc79a7',
}

export default function MonthlyChart({ range, readings }) {
  return (
    <section className="panel" aria-label="Monthly readings chart">
      <h2>Readings this month</h2>
      <p className="report-range">{formatRange(range)} · values in mg/dl</p>
      {readings.length === 0 ? (
        <p className="report-empty">No readings recorded for this month yet.</p>
      ) : (
        <div className="chart-wrapper">
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={buildChartData(range, readings)} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="day"
                tickFormatter={(day) => Number(day.slice(8))}
                interval="preserveStartEnd"
                minTickGap={12}
              />
              <YAxis domain={['dataMin - 10', 'dataMax + 10']} allowDecimals={false} width={40} />
              <Tooltip labelFormatter={formatDate} formatter={(value) => `${value} mg/dl`} />
              <Legend />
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
      )}
    </section>
  )
}