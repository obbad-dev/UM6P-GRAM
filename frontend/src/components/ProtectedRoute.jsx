import {useContext} from "react";
import {AuthContext} from "../context/AuthContext";
import {Navigate, Outlet} from 'react-router-dom';

function ProtectedRoute() {
	const {user, loading, error} = useContext(AuthContext);

	if (loading) 
		return <div>Loading...</div>;

	if (error) 
		return <div>Error: {error.message}</div>;
	
	if (!user) 
		return <Navigate to="/login" replace />;

	return <Outlet />;
}

export default ProtectedRoute;