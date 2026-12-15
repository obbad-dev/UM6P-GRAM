import { useState, useRef, useEffect } from 'react'
import { ChevronRight, Send } from 'lucide-react'
import MessageBubble from './MessageBubble'
import { chatAvatar } from './chatAvatar'

export default function ChatPanel({ conversation, onSend }) {
  const [draft, setDraft] = useState('')
  const messagesRef = useRef(null)

  useEffect(() => {
    const container = messagesRef.current

    container.scrollTop = container.scrollHeight
  }, [conversation.messages])

  function handleSubmit(event) {
    event.preventDefault()

    const text = draft.trim()

    if (!text) return

    onSend(text)
    setDraft('')
  }

  return (
    <section className="flex flex-col flex-1 min-w-0 min-h-0 bg-white">
      <header className="flex items-center gap-3 py-5 px-6 border-b border-[#e5e7e6]">
        <span className={chatAvatar(conversation.color)}>
          {conversation.initials}
        </span>

        <div className="flex-1 min-w-0">
          <h2 className="m-0 text-[16px] font-semibold text-[#252927]">
            {conversation.name}
          </h2>

          <p className="mt-[5px] mb-0 text-[12px] text-[#747975]">
            @{conversation.username} · {conversation.school}
          </p>
        </div>

        <button
          type="button"
          className="grid place-items-center size-9 border-none rounded-lg bg-transparent text-[#69716c] cursor-pointer disabled:cursor-default"
          title="Profile navigation coming soon"
          disabled
        >
          <ChevronRight size={22} />
        </button>
      </header>

      <div
        className="flex flex-col flex-1 min-h-0 overflow-y-auto gap-6 p-6"
        ref={messagesRef}
      >
        {conversation.messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            initials={conversation.initials}
            color={conversation.color}
          />
        ))}
      </div>

      <form
        className="flex items-center gap-2.5 py-5 px-6 border-t border-[#e5e7e6]"
        onSubmit={handleSubmit}
      >
        <input
          className="flex-1 min-w-0 py-[13px] px-4 border border-[#dedfdd] rounded-lg bg-[#f8f9f8] text-[#252927] [font-family:inherit] text-[14px] outline-none transition-[border-color] duration-150 ease-[ease] focus:border-[#ed5b35]"
          type="text"
          placeholder="Write a message..."
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />

        <button
          type="submit"
          className="grid place-items-center size-11 shrink-0 border-none rounded-lg bg-[#ed5b35] text-white cursor-pointer transition-[background-color] duration-150 ease-[ease] hover:bg-[#d94b28] disabled:opacity-50 disabled:cursor-default"
          disabled={!draft.trim()}
        >
          <Send size={19} />
        </button>
      </form>
    </section>
  )
}
