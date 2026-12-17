import { useState } from 'react'
import { Search } from 'lucide-react'
import './ConversationList.css'
import { getInitials } from '../utils/getInitials'

export default function ConversationList({
	conversations,
	selectedId,
	onSelect,
	isLoading
}) {
	const [search, setSearch] = useState('')

	const filteredConversations = conversations.filter(conversation =>
		conversation.user.fullName.toLowerCase().includes(search.toLowerCase())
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
				{filteredConversations.map(({user, lastMessage}) => (
					<button
						key={user.id}
						type="button"
						className={`conversation-item ${selectedId === user.id ? 'selected' : ''
							}`}
						onClick={() => onSelect(user.id)}
					>
						<span className={`conversation-avatar peach`}>
							{getInitials(user.fullName)}
						</span>

						<div className="conversation-info">
							<strong>{user.fullName}</strong>
							<p>{lastMessage?.content ?? `@${user.username}`}</p>
						</div>
					</button>
				))}

				{!isLoading && filteredConversations.length === 0 && (
					<p className="conversation-empty">No conversations found.</p>
				)}
			</div>
		</aside>
	)
}