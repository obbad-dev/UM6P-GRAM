import {Outlet} from 'react-router-dom';
import Sidebar from './Sidebar';

function CampusLayout() {
	return (
		<div className="
		  grid grid-cols-[216px_minmax(0,1fr)] min-h-dvh bg-[#f8f9fa] [@media(max-width:640px)]:grid-cols-1
		">
			<Sidebar hasUnreadMessages />
			<main className="min-w-0">
				<Outlet />
			</main>
		</div>
	);
}

export default CampusLayout;
