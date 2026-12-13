import { useState } from 'react'
import './Input.css'

function Input({
  label,
  id,
  type = 'text',
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false)

  const isPassword = type === 'password'

  return (
    <div className="input-group">

      <label htmlFor={id}>
        {label}
      </label>

      <div className="input-wrapper">

        <input
          id={id}
          type={
            isPassword && showPassword
              ? 'text'
              : type
          }
          className={isPassword ? 'password-input' : ''}
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            className="password-toggle"
            aria-label={
              showPassword
                ? 'Hide password'
                : 'Show password'
            }
            onClick={() => setShowPassword(!showPassword)}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"el
              strokeWidth="1.7"
            >
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />

              <circle cx="12" cy="12" r="3" />

              {showPassword && (
                <path d="M3 3l18 18" />
              )}
            </svg>
          </button>
        )}

      </div>
    </div>
  )
}

export default Input