import { Outlet } from 'react-router-dom'
import AuthHero from './AuthHero'

function AuthLayout() {
  return (
    <main className="page">

      <AuthHero />

      <section className="right-panel">

        {/* Logo */}
        <div className="brand">
          <div className="brand-icon">
            <span />
            <span />
            <span />
            <span />
          </div>

          <span>
            um6pgram<span className="dot">.</span>
          </span>
        </div>

        {/* Login or Registration */}
        <Outlet />

        {/* Footer */}
        <footer className="login-footer">
          <span>Made for the moments between lectures.</span>
          <span>UM6P · Rabat</span>
        </footer>

      </section>

    </main>
  )
}

export default AuthLayout