import './MessageBubble.css'

export default function MessageBubble({ message, initials, otherId }) {
  console.log('other: ', otherId)
  const isMine = message.senderId !== otherId;

  return (
    <div className={`message-row ${isMine ? 'outgoing' : 'incoming'}`}>

      {!isMine && (
        <span className="message-avatar">
          {initials}
        </span>
      )}

      <p className="message-bubble">
        {message.content}
      </p>

    </div>
  )
}