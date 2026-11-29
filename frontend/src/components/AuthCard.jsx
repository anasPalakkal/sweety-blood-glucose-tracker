export default function AuthCard({ title, footer, children }) {
  return (
    <main className="auth-page">
      <div className="card">
        <p className="brand">Sweety</p>
        <h1>{title}</h1>
        {children}
        <p className="auth-footer">{footer}</p>
      </div>
    </main>
  )
}