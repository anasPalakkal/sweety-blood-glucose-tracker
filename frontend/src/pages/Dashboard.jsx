import { useState } from 'react'
import { api } from '../api/client.js'
import AddReadingForm from '../components/AddReadingForm.jsx'
import DateSelector from '../components/DateSelector.jsx'
import Header from '../components/Header.jsx'
import MonthlyChart from '../components/MonthlyChart.jsx'
import ReadingList from '../components/ReadingList.jsx'
import ReportCard from '../components/ReportCard.jsx'
import { useReport } from '../hooks/useReport.js'
import { todayLocal } from '../utils/dates.js'

export default function Dashboard() {
  const [selectedDate, setSelectedDate] = useState(todayLocal)
  const { report, loading, error, refresh } = useReport(selectedDate)

  async function handleCreate(reading) {
    await api.post('/readings', reading)
    refresh()
  }

  async function handleUpdate(id, values) {
    await api.patch(`/readings/${id}`, values)
    refresh()
  }

  async function handleDelete(id) {
    await api.delete(`/readings/${id}`)
    refresh()
  }

  return (
    <>
      <Header />
      <main className="dashboard">
        <h1 className="visually-hidden">Dashboard</h1>
        <DateSelector value={selectedDate} onChange={setSelectedDate} />

        {error && (
          <div role="alert" className="alert alert-error report-error">
            <span>{error}</span>
            <button type="button" className="btn btn-secondary" onClick={refresh}>
              Retry
            </button>
          </div>
        )}

        <div className="dashboard-top">
          {/* The key resets the form (date and message) whenever the selected date changes. */}
          <AddReadingForm key={selectedDate} date={selectedDate} onCreate={handleCreate} />
          {report && (
            <ReadingList
              date={selectedDate}
              readings={report.daily.readings}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
            />
          )}
        </div>

        {loading && <p className="page-status">Loading reports…</p>}

        {report && (
          <>
            <div className="report-grid">
              <ReportCard title="Daily report" range={report.daily.range} summary={report.daily.summary} />
              <ReportCard
                title="Month-to-date report"
                range={report.monthToDate.range}
                summary={report.monthToDate.summary}
              />
              <ReportCard
                title="Previous month report"
                range={report.previousMonth.range}
                summary={report.previousMonth.summary}
              />
            </div>
            <MonthlyChart range={report.monthToDate.range} readings={report.monthToDate.readings} />
          </>
        )}
      </main>
    </>
  )
}