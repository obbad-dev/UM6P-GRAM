import { useState, useContext } from 'react'
import Button from '../components/Button'
import Input from '../components/Input'
import { Link } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'

function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { setUser } = useContext(AuthContext);

  async function handleLogin(event) {
    event.preventDefault()
    if (isSubmitting) return
    setIsSubmitting(true)
    setMessage('')

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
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
    <div className="w-full max-w-[400px] m-auto py-10">

      <p className="text-[10px] font-semibold tracking-[2px] text-[#ed5b35] mt-0 mb-5">
        THE UM6P COMMUNITY
      </p>

      <h2 className="
        text-[32px] font-semibold tracking-[-1.5px] leading-[1.2] mt-0 mb-4
        [@media(max-width:768px)]:text-[30px]
      ">
        Good to see you again.
      </h2>

      <p className="text-[14px] leading-[1.8] text-[#85858a] mt-0 mb-[30px]">
        The moments, the ideas, and the people.
        Catch up with your campus.
      </p>

      {/* Login form */}
      <form className="flex flex-col gap-5" onSubmit={handleLogin}>

        <Input
          id="username"
          label="Username"
          type="text"
          placeholder="Enter your username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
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

        <Button className="mt-[3px] w-full" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Logging in…' : 'Log in'}
          <span className="text-[19px] font-normal">→</span>
        </Button>

      </form>

      {/* Registration */}
      <p className="text-center my-6 text-[12px] text-[#929292]">
        New to um6pgram?{' '}

        <Link to="/register" className="text-[#ed5b35] bg-transparent border-none p-0 font-semibold cursor-pointer hover:underline">
          Join the community
        </Link>
      </p>

      {message && (
        <p className="text-[#666] text-[12px] text-center" role="status">
          {message}
        </p>
      )}

    </div>
  )
}

export default Login
