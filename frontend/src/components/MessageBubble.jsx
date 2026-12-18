import { chatAvatar } from './chatAvatar'
import Avatar from './Avatar'

export default function MessageBubble({ message, participant }) {
  const isMine = message.senderId !== participant.id;

  return (
    <div
      className={`flex items-center gap-2.5 shrink-0 ${isMine ? 'justify-end' : 'justify-start'}`}
    >
      {!isMine && (
        <Avatar
          user={participant}
          className={chatAvatar('peach', true)}
        />
      )}

      <p
        className={`max-w-[70%] m-0 py-3 px-4 rounded-2xl text-[14px] leading-[1.6] text-heading wrap-anywhere whitespace-pre-wrap ${isMine ? 'bg-chat-active' : 'bg-chat-received'}`}
      >
        {message.content}
      </p>
    </div>
  )
}
