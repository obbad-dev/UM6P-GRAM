import { useState } from 'react'
import Button from '../components/Button'
import { Link, useNavigate } from 'react-router-dom'
import Input from '../components/Input'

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
  const navigate = useNavigate()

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
        navigate('/login', { replace: true })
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
    <div className="w-full max-w-[400px] m-auto py-10">

      <p className="text-[10px] font-semibold tracking-[2px] text-[#ed5b35] mt-0 mb-5">
        JOIN THE UM6P COMMUNITY
      </p>

      <h2 className="
        text-[32px] font-semibold tracking-[-1.5px] leading-[1.2] mt-0 mb-4
        [@media(max-width:768px)]:text-[30px]
      ">
        Your story starts here.
      </h2>

      <p className="text-[14px] leading-[1.8] text-[#85858a] mt-0 mb-[30px]">
        Create your account and connect with your campus.
      </p>

      <form className="flex flex-col gap-5" onSubmit={handleRegister}>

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

        <div className="flex flex-col gap-[9px] [&>label]:text-[13px] [&>label]:font-semibold [&>label]:text-[#242830]">
          <label htmlFor="school">School</label>

          <div className="relative">
            <select
              className="
                w-full h-[49px] py-0 pl-[15px] border border-[#dedede] rounded-lg bg-white text-[#242830]
                [font-family:inherit] text-[14px] outline-none transition-[border-color] duration-200
                ease-[ease] focus:border-[#ed5b35] pr-[15px]
              "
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

        <Button className="mt-[3px] w-full" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'}
          <span className="text-[19px] font-normal">→</span>
        </Button>

      </form>

      <p className="text-center my-6 text-[12px] text-[#929292]">
        Already have an account?{' '}

        <Link to="/login" className="text-[#ed5b35] bg-transparent border-none p-0 font-semibold cursor-pointer hover:underline">
          Log in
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

export default Register
