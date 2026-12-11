import {Outlet} from 'react-router-dom';
import Sidebar from './Sidebar';

function CampusLayout() {
	return (
		<div className="campus-layout">
			<Sidebar hasUnreadMessages />
        	<main className="campus-page">
				<Outlet />
    		</main>
		</div>
	);
}

export default CampusLayout;