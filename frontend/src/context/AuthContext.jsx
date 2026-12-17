import { createContext, useState, useEffect } from 'react'

// oxlint-disable-next-line react/only-export-components
export const AuthContext = createContext(null)


function AuthProvider({children})
{
	const [user, setUser] = useState(null);
	const [error, setError] = useState(null);
	const [loading, setLoading] = useState(true);


	useEffect(() => {
		const controller = new AbortController();

		async function fetchUser() {
			try {
				const response = await fetch('/api/auth/me', {signal: controller.signal});

				if (controller.signal.aborted) 
					return;

				if (response.status === 401) {
					setUser(null);
					return;
				}

				if (!response.ok) {
					throw new Error(`HTTP Error ${response.status}`);
				}

				const data = await response.json();

				if (controller.signal.aborted) 
					return;

				setUser(data);
			}
			catch (error) {
				if (!controller.signal.aborted)
					setError(error);
			}
			finally {
				if (!controller.signal.aborted)
					setLoading(false);
			}
		}

		fetchUser();

		return () => {
			controller.abort();
		};
	}, []);

	return (
		<AuthContext.Provider value={{user, setUser, loading, error}}>
			{children}
		</AuthContext.Provider>
	);
}

export default AuthProvider;