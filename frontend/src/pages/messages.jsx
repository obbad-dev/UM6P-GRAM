import PageHeader from '../components/PageHeader'
import ConversationList from '../components/ConversationList'
import ChatPanel from '../components/ChatPanel'
import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom'
import { useOutletContext } from 'react-router'

const emptyMessages = [];

export default function Messages() {
	const [conversations, setConversations] = useState([]);
	const [selectedId, setSelectedId] = useState(null);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");

	const [history, setHistory] = useState(null);

	const [refreshConversation, setRefreshConversation] = useState(0);

	const [nextCursor, setNextCursor] = useState(null);
	const [isLoadingMore, setIsLoadingMore] = useState(false);

	const [searchParams] = useSearchParams();

	const { socketRef, isConnected } = useOutletContext();

	const requestedId = useRef(
		Number(searchParams.get('with')) || null
	);

	const [showChat, setShowChat] = useState(Boolean(requestedId.current));

	const [onlineStatuses, setOnlineStatuses] = useState({})

	const [isLoadingOlder, setIsLoadingOlder] = useState(false);

	const selectedConversation = conversations.find(
		conversation => conversation.user.id === selectedId
	)

	const messages = history?.participantId === selectedId
		? history.messages
		: emptyMessages;

	function handleSelect(id) {
		setSelectedId(id);
		setShowChat(true);
	}

	useEffect(() => {
		if (!isConnected) {
			setOnlineStatuses({});
			return;
		}

		const socket = socketRef.current;

		function handleNewMessage(message) {
			setHistory(current => {
				if (current?.participantId !== message.senderId)
					return current;

				return {
					...current,
					messages: [...current.messages, message]
				}
			});

			setRefreshConversation(current => current + 1);
		}

		function handleStatusChange({ userId, online }) {
			setOnlineStatuses(current => ({
				...current,
				[userId]: online
			}));
		}

		socket.on('new_message', handleNewMessage);
		socket.on('user_status_changed', handleStatusChange);

		return () => {
			socket.off('new_message', handleNewMessage);
			socket.off('user_status_changed', handleStatusChange);
		};

	}, [isConnected, socketRef]);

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
					messages: [...response.messages].reverse(),
					page: 1,
					hasMore: response.messages.length === 50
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

				let items = data.items
				const targetId = requestedId.current

				if (targetId && !items.some(item => item.user.id === targetId)) {
					const response = await fetch(`/api/conversations/${targetId}`, {
						signal: controller.signal
					})

					if (!response.ok)
						throw new Error(`Couldn't fetch conversation. ${response.status}`)

					const conversation = await response.json()

					items = [...items, conversation]

				}

				if (controller.signal.aborted)
					return;

				setConversations(current => [
					...items,
					...current.filter(convo =>
						!items.some(item => item.user.id === convo.user.id)
					)
				]);

				setSelectedId(current =>
					current ??
					targetId ??
					items[0]?.user.id ??
					null
				);

				setNextCursor(data.nextCursor)

				requestedId.current = null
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

	useEffect(() => {
		if (!isConnected)
			return

		const socket = socketRef.current;

		async function subscribeToUser(userId) {
			try {
				const response = await socket
					.timeout(5000)
					.emitWithAck('watch_user_status', {
						userId
					})

				if (!response.ok)
					throw new Error(response.error)

				setOnlineStatuses(current => {
					return { ...current, [response.userId]: response.online }
				})
			}
			catch (error) {
				setError(error.message);
			}
		}

		conversations.forEach(convo => {
			subscribeToUser(convo.user.id)
		})

		return () => {
			if (!socket.connected)
				return;

			conversations.forEach(convo => {
				socket.emit('unwatch_user_status', {
					userId: convo.user.id
				});
			});
		};

	}, [conversations, isConnected])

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

		setRefreshConversation(current => current + 1)
	}

	async function loadMoreConversations() {
		if (!nextCursor || isLoadingMore)
			return;

		setIsLoadingMore(true)
		setError('');

		try {
			const response = await fetch(`/api/conversations?cursor=${encodeURIComponent(nextCursor)}`)

			if (!response.ok)
				throw new Error(`Couldnt fetch more conversations. ${response.status}`)

			const data = await response.json()

			setConversations(current => [
				...current,
				...data.items.filter(item =>
					!current.some(convo => convo.user.id === item.user.id)
				)
			])

			setNextCursor(data.nextCursor)
		}
		catch (error) {
			setError(error.message)
		}
		finally {
			setIsLoadingMore(false)
		}
	}

	async function loadMoreMessages() {
		const socket = socketRef.current
		const participantId = selectedId
		if (!socket?.connected || history?.participantId !== participantId || !history.hasMore || isLoadingOlder)
			return

		setIsLoadingOlder(true)
		setError('')

		try {
			const response = await socket
				.timeout(5000)
				.emitWithAck("get_conversation", {
					otherUserId: participantId,
					page: history.page + 1
				})

			if (!response.ok)
				throw new Error(response.error)

			const oldMessages = [...response.messages].reverse();

			setHistory(current => {
				if (current?.participantId !== participantId)
					return current

				const uniqMsgs = oldMessages.filter((msg) => {
					return !current.messages.some(item => item.id === msg.id)
				})

				return {
					...current,
					messages: [...uniqMsgs, ...current.messages],
					page: current.page + 1,
					hasMore: response.messages.length === 50
				}

			});
		}
		catch (error) {
			setError(error.message)
		}
		finally {
			setIsLoadingOlder(false)
		}
	}

	return (
		<>
			<PageHeader
				title="Messages"
				subtitle="Stay connected with your campus community."
			/>

			{error && (
				<p className="text-red-700 bg-red-50 border border-red-200 rounded-lg py-2.5 px-3.5 mx-4 my-2.5 text-[13px]">
					{error}
				</p>
			)}

			<div className="flex h-[calc(100dvh-12rem)] md:h-[75vh] max-w-[1400px] mx-3 lg:mx-auto my-3 lg:my-[30px] bg-white border border-border rounded-xl overflow-hidden">
				<ConversationList
					conversations={conversations}
					selectedId={selectedId}
					// onSelect={setSelectedId}
					isLoading={isLoading}
					nextCursor={nextCursor}
					onLoadMore={loadMoreConversations}
					isLoadingMore={isLoadingMore}
					onlineStatuses={onlineStatuses}
					onSelect={handleSelect}
					showChat={showChat && Boolean(selectedConversation)}
				/>
				{selectedConversation &&
					<ChatPanel
						key={selectedId}
						participant={selectedConversation.user}
						messages={messages}
						onSend={handleSend}
						onlineStatuses={onlineStatuses}
						onLoadMore={loadMoreMessages}
						hasMore={history?.participantId === selectedId && history?.hasMore}
						isLoadingOlder={isLoadingOlder}
						showChat={showChat}
						onBack={() => setShowChat(false)}
					/>
				}
			</div >
		</>
	)
}
