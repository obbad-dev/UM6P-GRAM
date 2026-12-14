import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../components/Button'
import Input from '../components/Input'
import './auth.css'

const schools = [
  'ABS',
  'CC',
  'FGSES',
  'SCHOOL_1337',
  'SCI',
  'SHBM',
  'SASE',
  'PPS',
  'ISE',
]

function Register() {
  const [username, setUsername] = useState('')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [school, setSchool] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleRegister(event) {
    event.preventDefault()
    if (isSubmitting) return

    setIsSubmitting(true)
    setMessage('')

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, username, email, password, school }),
      })

      if (response.status === 201) {
        setPassword('')
        setMessage('Account created! You can now log in.')
        return
      }

      const data = await response.json().catch(() => ({}))
      const error = Array.isArray(data.message)
        ? data.message.join(' ')
        : data.message

      setMessage(error || `Registration failed (${response.status}).`)
    } catch {
      setMessage('Could not reach the server. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="login-content">

      <p className="login-eyebrow">
        JOIN THE UM6P COMMUNITY
      </p>

      <h2 className="login-title">
        Your story starts here.
      </h2>

      <p className="login-description">
        Create your account and connect with your campus.
      </p>

      <form className="login-form" onSubmit={handleRegister}>

        <Input
          id="fullname"
          label="Full Name"
          type="text"
          placeholder="Enter your full name"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          autoComplete="name"
          minLength={3}
          required
        />

        <Input
          id="username"
          label="Username"
          type="text"
          placeholder="Choose a username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
          minLength={3}
          required
        />

        <Input
          id="email"
          label="Email"
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />

        <div className="input-group">
          <label htmlFor="school">School</label>

          <div className="input-wrapper">
            <select
              id="school"
              value={school}
              onChange={(event) => setSchool(event.target.value)}
              required
            >
              <option value="" disabled>
                Choose your school
              </option>

              {schools.map((item) => (
                <option key={item} value={item}>
                  {item === 'SCHOOL_1337' ? '1337' : item}
                </option>
              ))}
            </select>
          </div>
        </div>

        <Input
          id="password"
          label="Password"
          type="password"
          placeholder="Enter your password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          minLength={8}
          required
        />

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'}
          <span className="button-arrow">→</span>
        </Button>

      </form>

      <p className="register-text">
        Already have an account?{' '}

        <Link to="/login" className="register-link">
          Log in
        </Link>
      </p>

      {message && (
        <p className="form-message" role="status">
          {message}
        </p>
      )}

    </div>
  )
}

export default Register