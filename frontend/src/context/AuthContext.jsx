import { createContext, useContext, useEffect, useState } from 'react'
import { api } from '../api/client.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        // Any failure here means there is no usable session; a real server problem shows up when logging in.
        api
            .get('/auth/me')
            .then((response) => setUser(response.data.data.user))
            .catch(() => setUser(null))
            .finally(() => setLoading(false))
    }, [])

    // An expired or invalid session on any request signs the user out in one place.
    useEffect(() => {
        const interceptorId = api.interceptors.response.use(
            (response) => response,
            (error) => {
                if (error.response?.status === 401) setUser(null)
                return Promise.reject(error)
            },
        )
        return () => api.interceptors.response.eject(interceptorId)
    }, [])

    async function startSession(path, body) {
        const response = await api.post(path, body)
        setUser(response.data.data.user)
    }

    const login = (credentials) => startSession('/auth/login', credentials)
    const register = (details) => startSession('/auth/register', details)

    async function logout() {
        await api.post('/auth/logout')
        setUser(null)
    }
    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext)
    if (!context) throw new Error('useAuth must be used within AuthProvider')
    return context
}