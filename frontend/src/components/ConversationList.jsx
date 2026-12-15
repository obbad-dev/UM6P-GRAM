import { useState } from 'react'
import { Search } from 'lucide-react'
import { chatAvatar } from './chatAvatar'

export default function ConversationList({
  conversations,
  selectedId,
  onSelect,
}) {
  const [search, setSearch] = useState('')

  const filteredConversations = conversations.filter((conversation) =>
    conversation.name.toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <aside className="flex flex-col w-[320px] shrink-0 box-border border-r border-[#e5e7e6] p-5 min-h-0">
      <h2 className="mt-0 mb-5 text-[18px] font-semibold text-[#252927]">
        Conversations
        <span className="text-[#747975] text-[14px] font-normal">
          {' '}
          ({conversations.length})
        </span>
      </h2>

      <div className="flex items-center gap-2.5 p-3 border border-[#dedfdd] rounded-lg text-[#747975] focus-within:border-[#ed5b35]">
        <Search size={17} />

        <input
          className="w-full min-w-0 bg-transparent border-none outline-none [font-family:inherit] text-[13px] text-[#252927]"
          type="text"
          placeholder="Search conversations..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1 mt-5 overflow-y-auto min-h-0">
        {filteredConversations.map((conversation) => (
          <button
            key={conversation.id}
            type="button"
            className={`flex items-center gap-3 w-full py-3.5 px-2.5 border-none rounded-lg text-left [font:inherit] cursor-pointer transition-[background-color] duration-150 ease-[ease] ${selectedId === conversation.id ? 'bg-[#fceee7]' : 'bg-transparent hover:bg-[#f5f6f5]'}`}
            onClick={() => onSelect(conversation.id)}
          >
            <span className={chatAvatar(conversation.color)}>
              {conversation.initials}
            </span>

            <div className="flex-1 min-w-0">
              <strong className="text-[14px] font-semibold text-[#252927]">
                {conversation.name}
              </strong>
              <p className="mt-[5px] mb-0 text-[12px] text-[#747975] truncate">
                {conversation.lastMessage}
              </p>
            </div>
          </button>
        ))}

        {filteredConversations.length === 0 && (
          <p className="text-center text-[13px] text-[#747975]">
            No conversations found.
          </p>
        )}
      </div>
    </aside>
  )
}
