import {Outlet, Navigate} from 'react-router-dom';
import {AuthContext} from '../context/AuthContext';
import {useContext} from 'react';

function GuestRoute()
{
	const {user, loading, error} = useContext(AuthContext);

	if (loading)
		return <div>Loading...</div>
	
	if (error)
		return <div>Error: {error.message}</div>
	
	if (user)
		return <Navigate to="/feed" replace />;


	return <Outlet />;
}

export default GuestRoute;