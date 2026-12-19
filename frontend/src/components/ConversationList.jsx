import { useState } from 'react'
import { Search } from 'lucide-react'
import { chatAvatar } from './chatAvatar'
import Avatar from './Avatar'

export default function ConversationList({
  conversations,
  selectedId,
  onSelect,
  isLoading,
  nextCursor,
  onLoadMore,
  isLoadingMore,
  onlineStatuses,
  showChat
}) {
  const [search, setSearch] = useState('')

  const filteredConversations = conversations.filter(conversation =>
    conversation.user.fullName.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <aside className={`${showChat ? 'hidden' : 'flex'} lg:flex flex-col w-full lg:w-[320px] shrink-0 lg:border-r border-border p-4 lg:p-5 min-h-0`}>
      <h2 className="mt-0 mb-5 text-[18px] font-semibold text-heading">
        Conversations
        <span className="text-muted text-[14px] font-normal">
          {' '}
          ({conversations.length})
        </span>
      </h2>

      <div className="flex items-center gap-2.5 p-3 border border-control-line rounded-lg text-muted focus-within:border-primary">
        <Search size={17} />

        <input
          className="w-full min-w-0 bg-transparent border-none outline-none [font-family:inherit] text-[13px] text-heading"
          type="text"
          placeholder="Search conversations..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1 mt-5 overflow-y-auto min-h-0">
        {filteredConversations.map(({ user, lastMessage }) => (
          <button
            key={user.id}
            type="button"
            className={`flex items-center gap-3 w-full py-3.5 px-2.5 border-none rounded-lg text-left [font:inherit] cursor-pointer transition-[background-color] duration-150 ease-[ease] ${selectedId === user.id ? 'bg-chat-active' : 'bg-transparent hover:bg-row-hover'}`}
            onClick={() => onSelect(user.id)}
          >
            <div className="relative shrink-0">
              <Avatar
                user={user}
                className={chatAvatar('peach')}
              />

              {onlineStatuses[user.id] && (
                <span
                  className="absolute bottom-0 right-0 size-3 rounded-full bg-green-500 border-2 border-white"
                  role="img"
                  aria-label="Online"
                />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <strong className="text-[14px] font-semibold text-heading">
                {user.fullName}
              </strong>
              <p className="mt-[5px] mb-0 text-[12px] text-muted truncate">
                {lastMessage?.content ?? `@${user.username}`}
              </p>
            </div>
          </button>
        ))}

        {nextCursor && (
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="py-3 text-[13px] font-medium text-[#747975] rounded-lg hover:bg-[#f5f6f5] hover:text-[#343a36] cursor-pointer transition-colors disabled:opacity-50"
          >
            {isLoadingMore ? 'Loading...' : 'Load more'}
          </button>
        )}

        {!isLoading && filteredConversations.length === 0 && (
          <p className="conversation-empty">No conversations found.</p>
        )}
      </div>
    </aside>
  )
}
