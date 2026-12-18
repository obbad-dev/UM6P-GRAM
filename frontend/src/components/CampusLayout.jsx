import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useState, useEffect, useRef } from 'react';
import {io} from 'socket.io-client'

function CampusLayout() {
	const socketRef = useRef(null)
	const [isConnected, setIsConnected] = useState(false)

	useEffect(() => {
		const socket = io({ autoConnect: false });

		socketRef.current = socket;

		socket.on('connect', () => {
			setIsConnected(true);
		})

		socket.on('disconnect', () => {
			setIsConnected(false);
		})

		socket.connect();

		return () => {
			socket.disconnect()
			socketRef.current = null;
		}
	}, [])

	return (
		<div className="
		  grid grid-cols-[216px_minmax(0,1fr)] min-h-dvh bg-[#f8f9fa] [@media(max-width:640px)]:grid-cols-1
		">
			<Sidebar />
			<main className="min-w-0">
				<Outlet context={{socketRef, isConnected}}/>
			</main>
		</div>
	);
}

export default CampusLayout;
