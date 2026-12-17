import PageHeader from '../components/PageHeader'
import ConversationList from '../components/ConversationList'
import ChatPanel from '../components/ChatPanel'
import { useState, useEffect, useContext, useRef } from 'react';
import { AuthContext } from '../context/AuthContext'
import { io } from 'socket.io-client'
import './messages.css'

const emptyMessages = [];

export default function Messages() {
	const [conversations, setConversations] = useState([]);
	const [selectedId, setSelectedId] = useState(null);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");

	const { user } = useContext(AuthContext);
	const socketRef = useRef(null);
	const [isConnected, setIsConnected] = useState(false);

	const [history, setHistory] = useState(null);

	const [refreshConversation, setRefreshConversation] = useState(0);

	const selectedConversation = conversations.find(
		conversation => conversation.user.id === selectedId
	)

	const messages = history?.participantId === selectedId
		? history.messages
		: emptyMessages;

	useEffect(() => {
		const socket = io({ autoConnect: false });

		socketRef.current = socket;

		socket.on('connect', () => {
			setIsConnected(true);
		})

		socket.on('disconnect', () => {
			setIsConnected(false);
		})

		socket.on('new_message', message => {
			setHistory(current => {
				if (current?.participantId !== message.senderId)
					return current
				return {
					...current,
					messages: [...current.messages, message]
				}
			})
			setConversations(current => {
				return (current.map((convo) => {
					if (convo.user.id !== message.senderId)
						return convo
					return {
						...convo,
						lastMessage: message
					}

				}))
			})

			setRefreshConversation(current => current + 1);
		});

		socket.connect();

		return () => {
			socket.disconnect();
			socketRef.current = null;
		}
	}, [user.id])

	useEffect(() => {

		if (!isConnected || selectedId == null)
			return;

		const socket = socketRef.current;
		let cancelled = false;

		async function fetchMessages() {
			setError('')

			try {
				const response = await socket
					.timeout(5000)
					.emitWithAck('get_conversation', {
						otherUserId: selectedId,
						page: 1
					})

				if (cancelled)
					return;

				if (!response.ok)
					throw new Error(response.error);

				setHistory({
					participantId: selectedId,
					messages: [...response.messages].reverse()
				})
			}
			catch (error) {
				if (!cancelled)
					setError(error.message);
			}
		}

		fetchMessages();


		return () => { cancelled = true }

	}, [selectedId, isConnected])

	useEffect(() => {
		const controller = new AbortController();

		setError('')

		async function getConversations() {
			try {
				const response = await fetch("/api/conversations", {
					signal: controller.signal,
				});

				if (!response.ok)
					throw new Error(`Couldn't fetch conversations. ${response.status}`)

				const data = await response.json();

				if (controller.signal.aborted)
					return;

				setConversations(data.items);
				setSelectedId(current => current ?? data.items[0]?.user.id ?? null);
			}
			catch (error) {
				if (!controller.signal.aborted)
					setError(error.message);
			}
			finally {
				if (!controller.signal.aborted)
					setIsLoading(false);
			}
		}

		getConversations();

		return () => controller.abort();

	}, [refreshConversation])

	async function handleSend(text) {
		const socket = socketRef.current;
		const receiverId = selectedId;

		if (!socket?.connected || receiverId === null)
			throw new Error('Not connected.');

		const response = await socket
			.timeout(5000)
			.emitWithAck('send_message', {
				receiverId,
				content: text
			});

		if (!response.ok)
			throw new Error(response.error);

		const message = response.message;

		setHistory((current) => {
			if (current?.participantId !== receiverId)
				return current;

			if (current.messages.some(item => item.id === message.id))
				return current;

			return {
				...current,
				messages: [...current.messages, message]
			}
		})

		setConversations((current) => {
			return current.map(convo => {
				if (convo.user.id === receiverId)
					return { ...convo, lastMessage: message }
				return convo
			})
		})

		setRefreshConversation(current => current + 1)

	}

	return (
		<>
			<PageHeader
				title="Messages"
				subtitle="Stay connected with your campus community."
			/>

			{error && (
				<p className="messages-error">{error}</p>
			)}

			<div className="messages-container">
				<ConversationList
					conversations={conversations}
					selectedId={selectedId}
					onSelect={setSelectedId}
					isLoading={isLoading}
				/>
				{selectedConversation &&
					<ChatPanel
						key={selectedId}
						participant={selectedConversation.user}
						messages={messages}
						onSend={handleSend}
					/>
				}
			</div>
		</>
	)
}