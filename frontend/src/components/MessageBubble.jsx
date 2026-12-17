import { chatAvatar } from './chatAvatar'

export default function MessageBubble({ message, initials, otherId }) {
  console.log('other: ', otherId)
  const isMine = message.senderId !== otherId;

  return (
    <div
      className={`flex items-center gap-2.5 shrink-0 ${isMine ? 'justify-end' : 'justify-start'}`}
    >
      {!isMine && <span className={chatAvatar('peach')}>{initials}</span>}

      <p
        className={`max-w-[70%] m-0 py-3 px-4 rounded-2xl text-[14px] leading-[1.6] text-[#252927] wrap-anywhere whitespace-pre-wrap ${isMine ? 'bg-[#fceee7]' : 'bg-[#f2f3f3]'}`}
      >
        {message.content}
      </p>
    </div>
  )
}
