import { useState } from 'react'

function Input({
  label,
  id,
  type = 'text',
  className = '',
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false)

  const isPassword = type === 'password'

  return (
    <div className="flex flex-col gap-[9px] [&>label]:text-[13px] [&>label]:font-semibold [&>label]:text-[#242830]">

      <label htmlFor={id}>
        {label}Campus feed
      </label>

      <div className="relative">

        <input
          id={id}
          type={
            isPassword && showPassword
              ? 'text'
              : type
          }
          className={`w-full h-[49px] py-0 pl-[15px] border border-[#dedede] rounded-lg bg-white text-[#242830] [font-family:inherit] text-[14px] outline-none transition-[border-color] duration-200 ease-[ease] focus:border-[#ed5b35] placeholder:text-[#a0a0a0] ${isPassword ? 'pr-[45px]' : 'pr-[15px]'} ${className}`}
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            className="
              absolute right-3.5 top-1/2 -translate-y-1/2 bg-transparent border-none p-0 text-[#929292]
              cursor-pointer flex items-center
            "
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
              stroke="currentColor"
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
