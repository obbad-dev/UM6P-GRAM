import { useState, useRef, useEffect } from 'react'
import { ArrowLeft, ChevronRight, Send } from 'lucide-react'
import MessageBubble from './MessageBubble'
import { chatAvatar } from './chatAvatar'
import Avatar from './Avatar'

export default function ChatPanel({ participant, messages, onSend, onlineStatuses, onLoadMore, hasMore, isLoadingOlder, showChat, onBack }) {
  const [draft, setDraft] = useState('')
  const messagesRef = useRef(null)

  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const lastMessageId = messages.at(-1)?.id;

  useEffect(() => {
    const container = messagesRef.current;

    container.scrollTop = container.scrollHeight;
  }, [lastMessageId, showChat])

  async function handleSubmit(event) {
    event.preventDefault()

    const text = draft.trim()

    if (!text || isSending)
      return

    setIsSending(true);
    setError('');

    try {
      await onSend(text)
      setDraft('')
    }
    catch (error) {
      setError(error.message);
    }
    finally {
      setIsSending(false)
    }
  }

  return (
    <section className={`${showChat ? 'flex' : 'hidden'} lg:flex flex-col flex-1 min-w-0 min-h-0 bg-white`}>
      <header className="flex items-center gap-2 lg:gap-3 py-3 px-3 lg:py-5 lg:px-6 border-b border-border">
        <button type="button" onClick={onBack} className="grid place-items-center size-9 shrink-0 rounded-lg text-caption cursor-pointer lg:hidden" aria-label="Back to conversations">
          <ArrowLeft size={21} />
        </button>
        <div className="relative shrink-0">
          <Avatar
            user={participant}
            className={chatAvatar('peach')}
          />

          {onlineStatuses[participant.id] && (
            <span
              className="absolute bottom-0 right-0 size-3 rounded-full bg-green-500 border-2 border-white"
              role="img"
              aria-label="Online"
            />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h2 className="m-0 text-[16px] font-semibold text-heading">
            {participant.fullName}
          </h2>

          <p className="mt-[5px] mb-0 text-[12px] text-muted">
            @{participant.username} · {participant.school}
          </p>
        </div>

        <button
          type="button"
          className="grid place-items-center size-9 border-none rounded-lg bg-transparent text-caption cursor-pointer disabled:cursor-default"
          title="Profile navigation coming soon"
          disabled
        >
          <ChevronRight size={22} />
        </button>
      </header>
      <div
        className="flex flex-col flex-1 min-h-0 overflow-y-auto gap-4 lg:gap-6 p-3 lg:p-6"
        ref={messagesRef}
      >
        {hasMore && (
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isLoadingOlder}
            className="self-center shrink-0 py-2 px-4 rounded-lg
                   text-[13px] font-medium text-muted
                   hover:bg-gray-100 cursor-pointer
                   disabled:opacity-50 disabled:cursor-default"
          >
            {isLoadingOlder ? 'Loading...' : 'Load older messages'}
          </button>
        )}

        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            participant={participant}
          />
        ))}
      </div>

      {error && (
        <p className="messages-error">{error}</p>
      )}

      <form
        className="flex items-center gap-2.5 py-3 px-3 lg:py-5 lg:px-6 border-t border-border"
        onSubmit={handleSubmit}
      >
        <input
          className="flex-1 min-w-0 py-[13px] px-4 border border-control-line rounded-lg bg-chat-input text-heading [font-family:inherit] text-[14px] outline-none transition-[border-color] duration-150 ease-[ease] focus:border-primary"
          type="text"
          placeholder="Write a message..."
          value={draft}
          onChange={event => setDraft(event.target.value)}
          disabled={isSending}
        />

        <button
          type="submit"
          className="grid place-items-center size-11 shrink-0 border-none rounded-lg bg-primary text-white cursor-pointer transition-[background-color] duration-150 ease-[ease] hover:bg-primary-hover disabled:opacity-50 disabled:cursor-default"
          disabled={!draft.trim() || isSending}
        >
          <Send size={19} />
        </button>
      </form>
    </section>
  )
}
