import { Outlet } from 'react-router-dom'
import AuthHero from './AuthHero'
import Brand from './Brand'
import './AuthLayout.css'

function AuthLayout() {
  return (
    <main className="page">
      <AuthHero />

      <section className="right-panel">
        <Brand />

        <Outlet />

        <footer className="login-footer">
          <span>Made for the moments between lectures.</span>
          <span>UM6P · Rabat</span>
        </footer>
      </section>
    </main>
  )
}

export default AuthLayout