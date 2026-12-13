import { useState } from 'react'
import { Search } from 'lucide-react'
import './ConversationList.css'

export default function ConversationList({
	conversations,
	selectedId,
	onSelect
}) {
	const [search, setSearch] = useState('')

	const filteredConversations = conversations.filter(conversation =>
		conversation.name.toLowerCase().includes(search.toLowerCase())
	)

	return (
		<aside className="conversations-panel">
			<h2>
				Conversations
				<span> ({conversations.length})</span>
			</h2>

			<div className="conversation-search">
				<Search size={17} />

				<input
					type="text"
					placeholder="Search conversations..."
					value={search}
					onChange={event => setSearch(event.target.value)}
				/>
			</div>

			<div className="conversation-list">
				{filteredConversations.map(conversation => (
					<button
						key={conversation.id}
						type="button"
						className={`conversation-item ${selectedId === conversation.id ? 'selected' : ''
							}`}
						onClick={() => onSelect(conversation.id)}
					>
						<span className={`conversation-avatar ${conversation.color}`}>
							{conversation.initials}
						</span>

						<div className="conversation-info">
							<strong>{conversation.name}</strong>
							<p>{conversation.lastMessage}</p>
						</div>
					</button>
				))}

				{filteredConversations.length === 0 && (
					<p className="conversation-empty">No conversations found.</p>
				)}
			</div>
		</aside>
	)
}