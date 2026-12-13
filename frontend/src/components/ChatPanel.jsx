import { useState, useRef, useEffect } from 'react'
import { ChevronRight, Send } from 'lucide-react'
import MessageBubble from './MessageBubble'
import './ChatPanel.css'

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

    if (!text)
      return

    onSend(text)
    setDraft('')
  }

  return (
    <section className={`chat-panel ${conversation.color}`}>

      <header className="chat-header">
        <span className="chat-avatar">
          {conversation.initials}
        </span>

        <div className="chat-user">
          <h2>{conversation.name}</h2>

          <p>
            @{conversation.username} · {conversation.school}
          </p>
        </div>

        <button
          type="button"
          className="chat-profile-link"
          title="Profile navigation coming soon"
          disabled
        >
          <ChevronRight size={22} />
        </button>
      </header>

      <div className="chat-messages" ref={messagesRef}>

        {conversation.messages.map(message => (
          <MessageBubble
            key={message.id}
            message={message}
            initials={conversation.initials}
          />
        ))}

      </div>

      <form className="chat-composer" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Write a message..."
          value={draft}
          onChange={event => setDraft(event.target.value)}
        />

        <button
          type="submit"
          className="chat-send"
          disabled={!draft.trim()}
        >
          <Send size={19} />
        </button>
      </form>

    </section>
  )
}