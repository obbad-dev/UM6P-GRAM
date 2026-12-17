import { Link, NavLink, useNavigate } from 'react-router-dom'
import { House, LogOut, MessageCircle, Plus, UserRound, Users } from 'lucide-react'
import Brand from './Brand'
import Button from './Button'
import { useContext } from 'react'
import { AuthContext } from '../context/AuthContext'
import { logout } from '../api/auth'

const menuItems = [
  { label: 'Feed', path: '/feed', icon: House },
  { label: 'Messages', path: '/messages', icon: MessageCircle },
  { label: 'Following', path: '/friends', icon: Users },
  { label: 'My profile', path: '/profile', icon: UserRound },
]

export default function Sidebar({ hasUnreadMessages = false }) {
  const { user, setUser } = useContext(AuthContext)
  const navigate = useNavigate()
  const username = user?.username
  const displayName = user?.fullName || username

  async function handleLogout() {
    try {
      await logout()
      setUser(null)
      navigate('/login', { replace: true })
    } catch (error) {
      console.error(error)
    }
  }

  return (
    <aside className="
      sticky top-0 h-dvh overflow-y-auto flex flex-col gap-6 pt-7 px-4 pb-4 bg-white border-r
      border-[#e8e8e6] text-[#252927] [@media(max-width:640px)]:static [@media(max-width:640px)]:h-auto
      [@media(max-width:640px)]:gap-4 [@media(max-width:640px)]:border-r-0
      [@media(max-width:640px)]:border-b
    ">
      <header>
        <Brand />
        <p className="text-[#777c79] text-[8px] tracking-[1.5px] uppercase mt-[5px] mb-0 ml-[37px]">The campus connection</p>
      </header>

      <div className="
        flex items-center gap-[7px] py-[15px] px-2.5 rounded-[7px] bg-[#f8f8f7] text-[9px] font-bold
        tracking-[1px] uppercase
      ">
        <span className="size-1.5 rounded-full bg-[#e85e37]" />
        UM6P Community
      </div>

      <nav aria-label="Your space">
        <p className="text-[#777c79] text-[9px] tracking-[1.5px] uppercase mt-0 mb-3 ml-3">Your space</p>

        <div className="grid gap-[5px] [@media(max-width:640px)]:grid-cols-2">
          {menuItems.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `flex items-center gap-3 min-h-[46px] py-0 px-[13px] rounded-lg text-[14px] no-underline
                [&>span]:ml-auto ${isActive
                  ? 'bg-[#fff0e9] text-[#bc4627] font-semibold'
                  : 'text-[#626764] hover:bg-[#f7f7f5]'}`
              }
            >
              <Icon size={19} strokeWidth={1.6} aria-hidden="true" />
              {label}

              {path === '/messages' && hasUnreadMessages && (
                <span
                  className="size-1.5 rounded-full bg-[#e85e37]"
                  role="img"
                  aria-label="Unread messages"
                />
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <Button
        type="button"
        className="flex! items-center w-full justify-center gap-2!"
        onClick={() => navigate('/posts/new')}
      >
        <Plus size={17} aria-hidden="true" />
        Create a post
      </Button>

      <footer className="mt-auto [&_small]:block [&_small]:text-[#747975] [&_small]:text-[11px]">
        <div className="
          pt-3 px-2.5 pb-[22px] border-b border-[#e8e8e6] [&_p]:mt-3 [&_p]:mb-[5px] [&_p]:text-[15px]
          [&_p]:leading-[1.6] [@media(max-width:640px)]:hidden
        ">
          <p>Small moments.<br />A shared campus.</p>
          <small>There’s a place for you here.</small>
        </div>

        <Link className="flex items-center gap-3 py-[18px] text-inherit text-[12px] no-underline [&_small]:mt-1" to="/profile">
          <span className="grid place-items-center size-[38px] rounded-full bg-[#f5dfcf] text-[#88583d]" aria-hidden="true">
            {displayName
              ? displayName.slice(0, 2).toUpperCase()
              : <UserRound size={16} />}
          </span>

          <span>
            <strong>{displayName || 'My account'}</strong>
            {username && <small>@{username}</small>}
          </span>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-3 text-[#6e736f] text-[11px] cursor-pointer"
        >
          <LogOut size={15} aria-hidden="true" />
          Log out
        </button>
      </footer>
    </aside>
  )
}
