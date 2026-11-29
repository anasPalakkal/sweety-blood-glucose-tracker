import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { getFormErrors } from '../api/client.js'
import AuthCard from '../components/AuthCard.jsx'
import FormField from '../components/FormField.jsx'
import { useAuth } from '../context/AuthContext.jsx'

function validate({ email, password }) {
    const errors = {}
    if (!email.trim()) errors.email = 'Email is required.'
    if (!password) errors.password = 'Password is required.'
    return errors
}

export default function Login() {
    const { login } = useAuth()
    const { state } = useLocation()
    const [form, setForm] = useState({ email: '', password: '' })
    const [errors, setErrors] = useState({})
    const [submitting, setSubmitting] = useState(false)

    const handleChange = (event) => setForm({ ...form, [event.target.name]: event.target.value })

    async function handleSubmit(event) {
        event.preventDefault()
        const fieldErrors = validate(form)
        setErrors(fieldErrors)
        if (Object.keys(fieldErrors).length > 0) return

        setSubmitting(true)
        try {
            await login(form)
        } catch (error) {
            setErrors(getFormErrors(error))
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <AuthCard
            title="Log in"
            subtitle="Log in to record and review your readings."
            footer={
                <>
                    No account yet? <Link to="/register">Register</Link>
                </>
            }
        >
            {state?.registered && (
                <p role="status" className="alert alert-success">
                    Account created. Please log in.
                </p>
            )}
            <form onSubmit={handleSubmit} noValidate>
                <FormField
                    id="email"
                    name="email"
                    type="email"
                    label="Email"
                    autoComplete="email"
                    value={form.email}
                    onChange={handleChange}
                    error={errors.email}
                />
                <FormField
                    id="password"
                    name="password"
                    type="password"
                    label="Password"
                    autoComplete="current-password"
                    value={form.password}
                    onChange={handleChange}
                    error={errors.password}
                />
                {errors.form && (
                    <p role="alert" className="alert alert-error">
                        {errors.form}
                    </p>
                )}
                <button type="submit" className="btn" disabled={submitting}>
                    {submitting ? 'Logging in…' : 'Log in'}
                </button>
            </form>
        </AuthCard>
    )
}