import { Check, ChevronDown, MessageCircle, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from './Button'

const avatarColors = {
  green: 'bg-[#dfe8e2] text-[#4f695b]',
  purple: 'bg-[#ebe5f4] text-[#73628b]',
  pink: 'bg-[#f4e1e7] text-[#91596b]',
  blue: 'bg-[#dcebf1] text-[#416577]',
  peach: 'bg-[#f8e5d8] text-[#8a5d41]',
}

export default function FriendCard({ person, onAdd, onRemove }) {
  return (
    <article className="
      flex flex-col items-center py-[26px] px-4 border border-[#e5e7e6] rounded-xl bg-white text-center
      [&_h3]:mt-3.5 [&_h3]:mb-[5px] [&_h3]:text-[16px]
    ">
      <span
        className={`grid size-[66px] place-items-center rounded-full text-[20px] font-semibold ${avatarColors[person.color] ?? ''}`}
        aria-hidden="true"
      >
        {person.initials}
      </span>

      <h3>{person.name}</h3>
      <p className="m-0 text-[#69716c] text-[13px]">@{person.username}</p>
      <p className="my-4 text-[#69716c] text-[13px]">{person.school}</p>

      <div className="inline-flex items-center justify-center gap-2 mt-auto">
        {person.isFriend ? (
          <>
            <details className="relative">
              <summary className="
                inline-flex items-center justify-center gap-2 min-h-9 py-[7px] px-3 border
                border-[#dedfdd] rounded-[7px] bg-white text-[#343a36] text-[13px] cursor-pointer
                list-none [&::-webkit-details-marker]:hidden hover:bg-[#f5f6f5]
              ">
                <Check size={15} aria-hidden="true" />
                Friends
                <ChevronDown size={13} aria-hidden="true" />
              </summary>

              <button
                type="button"
                className="
                  absolute z-1 top-[calc(100%_+_4px)] left-0 py-[9px] px-3 border border-[#dedfdd]
                  rounded-[7px] bg-white text-[#a33d24] whitespace-nowrap cursor-pointer
                "
                onClick={() => onRemove(person)}
              >
                Remove friend
              </button>
            </details>

            <Link
              className="
                inline-flex items-center justify-center gap-2 size-9 rounded-[7px] text-[#545d57]
                hover:bg-[#f5f6f5]
              "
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
            className="
              min-h-9! py-[7px]! px-3! border-[#dedfdd]! rounded-[7px]! text-[#343a36]! font-normal!
              text-[13px]!
            "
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
