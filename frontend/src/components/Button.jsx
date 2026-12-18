const variants = {
 primary: 'bg-primary text-white border-transparent hover:bg-primary-hover',
  secondary: 'bg-white text-body border-input-line hover:bg-button-hover',
}

function Button({
  children,
  variant = 'primary',
  type = 'button',
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      className={`
        inline-flex items-center justify-center gap-3 py-[15px] px-6 min-h-12
        border rounded-lg [font-family:inherit] text-[14px] font-semibold cursor-pointer
        transition-[background-color] duration-200 ease-[ease]
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variants[variant] ?? ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export default Button
