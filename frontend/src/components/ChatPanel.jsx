import { useState, useRef, useEffect } from 'react'
import { ChevronRight, Send } from 'lucide-react'
import MessageBubble from './MessageBubble'
import { getInitials } from '../utils/getInitials'
import './ChatPanel.css'

export default function ChatPanel({ participant, messages, onSend }) {
  const [draft, setDraft] = useState('')
  const messagesRef = useRef(null)

  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    const container = messagesRef.current

    container.scrollTop = container.scrollHeight
  }, [messages])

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
    <section className={`chat-panel peach`}>

      <header className="chat-header">
        <span className="chat-avatar">
          {getInitials(participant.fullName)}
        </span>

        <div className="chat-user">
          <h2>{participant.fullName}</h2>

          <p>
            @{participant.username} · {participant.school}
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

        {messages.map(message => (
          <MessageBubble
            key={message.id}
            message={message}
            otherId={participant.id}
            initials={getInitials(participant.fullName)}
          />
        ))}

      </div>

      {error && (
        <p className="messages-error">{error}</p>
      )}

      <form className="chat-composer" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Write a message..."
          value={draft}
          onChange={event => setDraft(event.target.value)}
          disabled={isSending}
        />

        <button
          type="submit"
          className="chat-send"
          disabled={!draft.trim() || isSending}
        >
          <Send size={19} />
        </button>
      </form>

    </section>
  )
}