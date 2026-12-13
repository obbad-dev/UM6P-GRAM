import { useState, useContext } from 'react'
import Button from '../components/Button'
import Input from '../components/Input'
import { Link } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import './auth.css'

function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { setUser } = useContext(AuthContext); 

  async function handleLogin(event) {
    event.preventDefault()
    if (isSubmitting) return
Username
    setIsSubmitting(true)
    setMessage('')

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (response.ok) {
        setUser(data);
        return
      }

      const error = Array.isArray(data.message)
        ? data.message.join(' ')
        : data.message

      setMessage(error || `Login failed (${response.status}).`)
    } catch {
      setMessage('Could not get a response from the login service.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="login-content">

      <p className="login-eyebrow">
        THE UM6P COMMUNITY
      </p>

      <h2 className="login-title">
        Good to see you again.
      </h2>

      <p className="login-description">
        The moments, the ideas, and the people.
        Catch up with your campus.
      </p>

      {/* Login form */}
      <form className="login-form" onSubmit={handleLogin}>

        <Input
          id="username"
          label="Username"
          type="text"
          placeholder="Enter your username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="email"
          required
        />

        <Input
          id="password"
          label="Password"
          type="password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          minLength={8}
          required
        />

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Logging in…' : 'Log in'}
          <span className="button-arrow">→</span>
        </Button>

      </form>

      {/* Registration */}
      <p className="register-text">
        New to um6pgram?{' '}

        <Link to="/register" className="register-link">
          Join the community
        </Link>
      </p>

      {message && (
        <p className="form-message" role="status">
          {message}
        </p>
      )}

      {/* Demo information */}
      <div className="demo-notice">

        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <rect x="5" y="10" width="14" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          <circle cx="12" cy="15" r="1" />
        </svg>

        <p>
          Frontend demo · no real account required.
          <br />
          Use a sample password, not your university password.
        </p>

      </div>

    </div>
  )
}

export default Login