import './ContentLayout.css';
import RightSidebar from './RightSidebar';

function ContentLayout({ children }) {
	return (
		<div className="content-layout">
			<div className="content-layout-main">
				{children}
			</div>

			<RightSidebar />
		</div>
	);
}

export default ContentLayout;