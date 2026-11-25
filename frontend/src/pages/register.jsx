import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../components/Button'
import Input from '../components/Input'

function Register() {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')

  function handleRegister(event) {
    event.preventDefault()

    setMessage('Registration form validated. Backend not connected yet.')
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
          id="username"
          label="Username"
          type="text"
          placeholder="Choose a username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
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

        <Input
          id="password"
          label="Password"
          type="password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          minLength={8}
          required
        />

        <Button type="submit">
          Create account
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