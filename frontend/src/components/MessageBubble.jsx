import './MessageBubble.css'

export default function MessageBubble({ message, initials }) {
  const isMine = message.sender === 'me'

  return (
    <div className={`message-row ${isMine ? 'outgoing' : 'incoming'}`}>

      {!isMine && (
        <span className="message-avatar">
          {initials}
        </span>
      )}

      <p className="message-bubble">
        {message.text}
      </p>

    </div>
  )
}