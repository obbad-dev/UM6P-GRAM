import PageHeader from '../components/PageHeader'
import ConversationList from '../components/ConversationList'
import ChatPanel from '../components/ChatPanel'
import { useState } from 'react'

const initialConversations = [
  {
    id: 1,
    name: 'Aya Benali',
    username: 'aya.benali',
    initials: 'AB',
    school: 'Computer Science',
    lastMessage: "Sure! I'll meet you at the usual spot.",
    color: 'peach',
    messages: [
      {
        id: 1,
        sender: 'them',
        text: 'Hey, are you on campus?',
      },
      {
        id: 2,
        sender: 'me',
        text: "Yes, I'm at the library right now.",
      },
      {
        id: 3,
        sender: 'them',
        text: 'Great! Are you free in 30 minutes?',
      },
      {
        id: 4,
        sender: 'me',
        text: "Sure! I'll meet you at the usual spot.",
      },
    ],
  },
  {
    id: 2,
    name: 'Omar El Fassi',
    username: 'omar.elfassi',
    initials: 'OE',
    school: 'Computer Science',
    lastMessage: 'Thanks for the notes!',
    color: 'green',
    messages: [
      {
        id: 1,
        sender: 'me',
        text: 'Did you receive the lecture notes?',
      },
      {
        id: 2,
        sender: 'them',
        text: 'Thanks for the notes!',
      },
    ],
  },
  {
    id: 3,
    name: 'Sara Mansouri',
    username: 'sara.mansouri',
    initials: 'SM',
    school: 'Computer Science',
    lastMessage: 'See you at the library!',
    color: 'purple',
    messages: [
      {
        id: 1,
        sender: 'me',
        text: 'Are we studying together today?',
      },
      {
        id: 2,
        sender: 'them',
        text: 'See you at the library!',
      },
    ],
  },
]

export default function Messages() {
  const [conversations, setConversations] = useState(initialConversations)
  const [selectedId, setSelectedId] = useState(1)

  const selectedConversation = conversations.find(
    (conversation) => conversation.id === selectedId,
  )

  function handleSend(text) {
    const newMessage = {
      id: crypto.randomUUID(),
      sender: 'me',
      text,
    }

    setConversations((currentConversations) =>
      currentConversations.map((conversation) => {
        if (conversation.id !== selectedId) return conversation

        return {
          ...conversation,
          lastMessage: text,
          messages: [...conversation.messages, newMessage],
        }
      }),
    )
  }

  return (
    <>
      <PageHeader
        title="Messages"
        subtitle="Stay connected with your campus community."
      />

      <div className="flex h-[75vh] max-w-[1400px] my-[30px] mx-auto bg-white border border-[#e5e7e6] rounded-xl overflow-hidden">
        <ConversationList
          conversations={conversations}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
        <ChatPanel
          key={selectedId}
          conversation={selectedConversation}
          onSend={handleSend}
        />
      </div>
    </>
  )
}
