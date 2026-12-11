import { Check, ChevronDown, MessageCircle, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from './Button'

export default function FriendCard({ person, onAdd, onRemove }) {
  return (
    <article className="friend-card">
      <span
        className={`friend-avatar friend-avatar-${person.color}`}
        aria-hidden="true"
      >
        {person.initials}
      </span>

      <h3>{person.name}</h3>
      <p className="friend-username">@{person.username}</p>
      <p className="friend-school">{person.school}</p>

      <div className="friend-actions">
        {person.isFriend ? (
          <>
            <details className="friend-menu">
              <summary className="friend-status">
                <Check size={15} aria-hidden="true" />
                Friends
                <ChevronDown size={13} aria-hidden="true" />
              </summary>

              <button
                type="button"
                className="friend-remove"
                onClick={() => onRemove(person)}
              >
                Remove friend
              </button>
            </details>

            <Link
              className="friend-message"
              to={`/messages?with=${encodeURIComponent(person.username)}`}
              aria-label={`Message ${person.name}`}
              title={`Message ${person.name}`}
            >
              <MessageCircle size={18} aria-hidden="true" />
            </Link>
          </>
        ) : (
          <Button
            variant="secondary"
            className="friend-add"
            onClick={() => onAdd(person)}
          >
            <UserPlus size={15} aria-hidden="true" />
            Add friend
          </Button>
        )}
      </div>
    </article>
  )
}