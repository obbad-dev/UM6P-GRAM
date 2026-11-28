import { Link, NavLink, useNavigate } from 'react-router-dom'
import { House, LogOut, MessageCircle, Plus, UserRound, Users } from 'lucide-react'
import Brand from './Brand'
import Button from './Button'
import './Sidebar.css'

const menuItems = [
  { label: 'Feed', path: '/feed', icon: House },
  { label: 'Messages', path: '/messages', icon: MessageCircle },
  { label: 'Friends', path: '/friends', icon: Users },
  { label: 'My profile', path: '/profile', icon: UserRound },
]

export default function Sidebar({ currentUser, hasUnreadMessages = false }) {
  const navigate = useNavigate()
  const username = currentUser?.username?.trim()
  const displayName = currentUser?.name?.trim() || username

  return (
    <aside className="sidebar">
      <header>
        <Brand />
        <p className="sidebar-tagline">The campus connection</p>
      </header>

      <div className="sidebar-community">
        <span className="sidebar-dot" />
        UM6P Community
      </div>

      <nav aria-label="Your space">
        <p className="sidebar-label">Your space</p>

        <div className="sidebar-menu">
          {menuItems.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                isActive ? 'sidebar-link is-active' : 'sidebar-link'
              }
            >
              <Icon size={19} strokeWidth={1.6} aria-hidden="true" />
              {label}

              {path === '/messages' && hasUnreadMessages && (
                <span
                  className="sidebar-dot"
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
        className="sidebar-create"
        onClick={() => navigate('/posts/new')}
      >
        <Plus size={17} aria-hidden="true" />
        Create a post
      </Button>

      <footer className="sidebar-footer">
        <div className="sidebar-note">
          <span aria-hidden="true">✳</span>
          <p>Small moments.<br />A shared campus.</p>
          <small>There’s a place for you here.</small>
        </div>

        <Link className="sidebar-account" to="/profile">
          <span className="sidebar-avatar" aria-hidden="true">
            {displayName
              ? displayName.slice(0, 2).toUpperCase()
              : <UserRound size={16} />}
          </span>

          <span>
            <strong>{displayName || 'My account'}</strong>
            {username && <small>@{username}</small>}
          </span>
        </Link>

        <Link className="sidebar-back" to="/login">
          <LogOut size={15} aria-hidden="true" />
          Back to login
        </Link>
      </footer>
    </aside>
  )
}