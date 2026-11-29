import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, getFormErrors } from '../api/client.js'
import AuthCard from '../components/AuthCard.jsx'
import FormField from '../components/FormField.jsx'

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/

function validate({ name, email, password }) {
    const errors = {}

    if (!name.trim()) errors.name = 'Name is required.'
    else if (name.trim().length > 100) errors.name = 'Name must be at most 100 characters.'

    if (!email.trim()) errors.email = 'Email is required.'
    else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Please enter a valid email address.'

    if (!password) errors.password = 'Password is required.'
    else if (password.length < 8) errors.password = 'Password must be at least 8 characters.'
    else if (password.length > 72) errors.password = 'Password is too long.'

    return errors
}

export default function Register() {
    const navigate = useNavigate()
    const [form, setForm] = useState({ name: '', email: '', password: '' })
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
            await api.post('/auth/register', form)
            navigate('/login', { replace: true, state: { registered: true } })
        } catch (error) {
            setErrors(getFormErrors(error))
            setSubmitting(false)
        }
    }

    return (
        <AuthCard
            title="Create your account"
            subtitle="Create an account to start tracking your readings."
            footer={
                <>
                    Already registered? <Link to="/login">Log in</Link>
                </>
            }
        >
            <form onSubmit={handleSubmit} noValidate>
                <FormField
                    id="name"
                    name="name"
                    label="Name"
                    autoComplete="name"
                    value={form.name}
                    onChange={handleChange}
                    error={errors.name}
                />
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
                    autoComplete="new-password"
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
                    {submitting ? 'Creating account…' : 'Register'}
                </button>
            </form>
        </AuthCard>
    )
}