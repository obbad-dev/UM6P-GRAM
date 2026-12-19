import { Link, NavLink, useNavigate } from 'react-router-dom'
import { House, LogOut, MessageCircle, Plus, UserRound, Users } from 'lucide-react'
import Brand from './Brand'
import Button from './Button'
import { useContext } from 'react'
import { AuthContext } from '../context/AuthContext'
import { logout } from '../api/auth'
import Avatar from './Avatar'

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
    <>
      <aside className="hidden md:flex sticky top-0 h-dvh overflow-y-auto flex-col gap-6 pt-7 px-4 pb-4 bg-white border-r border-divider text-heading">
        <header>
          <Brand />
          <p className="text-nav-label text-[8px] tracking-[1.5px] uppercase mt-[5px] mb-0 ml-[37px]">The campus connection</p>
        </header>

        <div className="flex items-center gap-[7px] py-[15px] px-2.5 rounded-[7px] bg-community text-[9px] font-bold tracking-[1px] uppercase">
          <span className="size-1.5 rounded-full bg-badge" />
          UM6P Community
        </div>

        <nav>
          <p className="text-nav-label text-[9px] tracking-[1.5px] uppercase mt-0 mb-3 ml-3">Your space</p>

          <div className="grid gap-[5px] [@media(max-width:640px)]:grid-cols-2">
            {menuItems.map(({ label, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) =>
                  `flex items-center gap-3 min-h-[46px] py-0 px-[13px] rounded-lg text-[14px] no-underline
                [&>span]:ml-auto ${isActive
                    ? 'bg-surface text-accent font-semibold'
                    : 'text-nav hover:bg-nav-hover'}`
                }
              >
                <Icon size={19} strokeWidth={1.6} aria-hidden="true" />
                {label}

                {path === '/messages' && hasUnreadMessages && (
                  <span
                    className="size-1.5 rounded-full bg-badge"
                    role="img"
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

        <footer className="mt-auto [&_small]:block [&_small]:text-muted [&_small]:text-[11px]">
          <div className="
          pt-3 px-2.5 pb-[22px] border-b border-divider [&_p]:mt-3 [&_p]:mb-[5px] [&_p]:text-[15px]
          [&_p]:leading-[1.6] [@media(max-width:640px)]:hidden
        ">
            <p>Small moments.<br />A shared campus.</p>
            <small>There’s a place for you here.</small>
          </div>

          <Link className="flex items-center gap-3 py-[18px] text-inherit text-[12px] no-underline [&_small]:mt-1" to="/profile">
            <Avatar
              user={user}
              className="size-[38px] bg-sidebar-bg text-sidebar-ink"
            />

            <span>
              <strong>{displayName || 'My account'}</strong>
              {username && <small>@{username}</small>}
            </span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-3 text-logout text-[11px] cursor-pointer"
          >
            <LogOut size={15} aria-hidden="true" />
            Log out
          </button>
        </footer>
      </aside >
      <nav className="fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 gap-1 px-2 py-2 bg-white border-t border-divider md:hidden">
        {menuItems.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) => `
                relative flex flex-col items-center justify-center
                gap-1 min-h-[48px] rounded-lg text-[10px]
                ${isActive
                ? 'bg-surface text-accent font-semibold'
                : 'text-nav'}
            `}
          >
            <Icon size={21} strokeWidth={1.6} />
            {label === 'My profile' ? 'Profile' : label}

            {path === '/messages' && hasUnreadMessages && (
              <span className="absolute top-1 right-2 size-2 rounded-full bg-badge" />
            )}
          </NavLink>
        ))}

        <button
          type="button"
          onClick={handleLogout}
          className="flex flex-col items-center justify-center gap-1 text-[10px] text-logout cursor-pointer"
        >
          <LogOut size={21} strokeWidth={1.6} />
          Log out
        </button>

      </nav>
    </>
  )
}
