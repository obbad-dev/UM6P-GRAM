import { useState, useContext } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import Input from './Input'
import Button from './Button'
import './EditProfileModal.css'
import { AuthContext } from '../context/AuthContext'
import { schools } from '../constants/school'


function EditProfileModal() {
	const { user, setUser } = useContext(AuthContext);
	const navigate = useNavigate();

	const [fullName, setFullName] = useState(user.fullName);
	const [username, setUsername] = useState(user.username);
	const [bio, setBio] = useState(user.bio ?? '');
	const [school, setSchool] = useState(user.school);

	const [isSubmitting, setIsSubmitting] = useState(false);
	const [message, setMessage] = useState('');

	function closeModal() {
		navigate("/profile", { replace: true });
	}

	async function handleSave(event) {
		event.preventDefault()

		if (isSubmitting)
			return;

		setIsSubmitting(true);
		setMessage('');

		try {
			const response = await fetch('/api/users/me', {
				method: "PATCH",
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					fullName,
					username,
					school,
					bio,
				})
			})

			if (!response.ok) {
				const data = await response.json().catch(() => ({}));

				const error = Array.isArray(data.message)
					? data.message.join(' ')
					: data.message;

				setMessage(error || `Update failed (${response.status}).`);
				return;
			}


			// fix: (pipironi) update with the values back from endpoint
			setUser({
				...user,
				fullName,
				username,
				bio,
				school
			})

			closeModal()
		}
		catch {
			setMessage('Could not reach the server.')
		}
		finally {
			setIsSubmitting(false);
		}

	}

	return createPortal(
		<div className="modal-overlay">
			<div className="modal-panel">

				<header className="modal-header">
					<h2 id="edit-profile-title">Edit profile</h2>

					<button type='button' className="modal-close" disabled={isSubmitting} onClick={closeModal}>
						<X size={20} />
					</button>
				</header>

				<p className="modal-description">
					Make your profile feel more like you.
				</p>

				<form className="profile-edit-form" onSubmit={handleSave}>

					<Input
						id="profile-name"
						label="Full name"
						value={fullName}
						onChange={event => setFullName(event.target.value)}
						required
					/>

					<Input
						id="profile-username"
						label="Username"
						value={username}
						onChange={event => setUsername(event.target.value)}
						required
					/>

					<div className="profile-bio-input">
						<label htmlFor="profile-bio">Biography</label>

						<textarea
							id="profile-bio"
							value={bio}
							onChange={event => setBio(event.target.value)}
							placeholder="Tell us a little about yourself..."
							rows={4}
							maxLength={250}
						/>

						<small>{bio.length}/250</small>
					</div>

					<div className="input-group">
						<label htmlFor="profile-school">School</label>

						<div className="input-wrapper">
							<select
								id="profile-school"
								value={school}
								onChange={event => setSchool(event.target.value)}
								required
							>
								{schools.map(item => (
									<option key={item} value={item}>
										{item === 'SCHOOL_1337' ? '1337' : item}
									</option>
								))}
							</select>
						</div>
					</div>

					<div className="modal-actions">
						<Button variant="secondary" disabled={isSubmitting} onClick={closeModal}>
							Cancel
						</Button>

						<Button type="submit" disabled={isSubmitting}>
							{isSubmitting ? 'Saving...' : 'Save changes'}
						</Button>
					</div>
					{message && (
						<p className="form-message">
							{message}
						</p>
					)}

				</form>

			</div>
		</div>
		, document.body
	);
}

export default EditProfileModal;