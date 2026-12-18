import { Link, Outlet } from 'react-router-dom'
import AuthHero from './AuthHero'
import Brand from './Brand'

function AuthLayout() {
  return (
    <main className="
      grid grid-cols-2 gap-0 min-h-screen p-2 [@media(max-width:768px)]:grid-cols-1
      [@media(max-width:768px)]:p-0
    ">
      <AuthHero />

      <section className="
        flex min-w-0 flex-col pt-8 px-[50px] pb-6 [@media(max-width:1100px)]:pt-[30px]
        [@media(max-width:1100px)]:px-[30px] [@media(max-width:1100px)]:pb-[30px]
        [@media(max-width:768px)]:min-h-screen [@media(max-width:768px)]:p-[25px]!
      ">
        <Brand />

        <Outlet />

        <footer className="@container text-[10px] text-caption">
          <div className="grid items-center gap-3 text-center @min-[600px]:grid-cols-[1fr_auto_1fr]">

            <span className="@min-[600px]:text-left">
              Made for the moments between lectures.
            </span>

            <div className="flex justify-center gap-4 text-xs">
              <Link to="/privacy" className="hover:text-primary hover:underline">
                Privacy Policy
              </Link>

              <Link to="/terms" className="hover:text-primary hover:underline">
                Terms of Service
              </Link>
            </div>

            <span className="@min-[600px]:text-right">
              UM6P · Rabat
            </span>

          </div>
        </footer>
      </section>
    </main>
  )
}

export default AuthLayout
