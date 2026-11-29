export default function AuthCard({ title, subtitle, footer, children }) {
  return (
    <main className="auth-page">
      <div className="auth-shell">
        <p className="brand">Sweety</p>
        <div className="card">
          <header className="auth-heading">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </header>
          {children}
        </div>
        <p className="auth-footer">{footer}</p>
      </div>
    </main>
  )
}