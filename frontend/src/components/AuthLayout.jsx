import { Outlet } from 'react-router-dom'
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

        <footer className="flex justify-between gap-[15px] text-[10px] text-auth-footer [@media(max-width:768px)]:text-[9px]">
          <span>Made for the moments between lectures.</span>
          <span>UM6P · Rabat</span>
        </footer>
      </section>
    </main>
  )
}

export default AuthLayout
