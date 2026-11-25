import { useState } from 'react'
import Button from '../components/Button'
import Input from '../components/Input'

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')

  function handleLogin(event) {
    event.preventDefault()

    setMessage('Demo form validated. Backend not connected yet.')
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
          id="email"
          label="University email"
          type="email"
          placeholder="you@um6p.ma"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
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

        <Button type="submit">
          Log in to demo
          <span className="button-arrow">→</span>
        </Button>

      </form>

      {/* Registration */}
      <p className="register-text">
        New to um6pgram?{' '}

        <button
          type="button"
          className="register-link"
          onClick={() => setMessage('Registration coming soon.')}
        >
          Join the community
        </button>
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