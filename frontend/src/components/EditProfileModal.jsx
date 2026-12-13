import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { X } from 'lucide-react'
import Input from './Input'
import Button from './Button'
import './EditProfileModal.css'

function EditProfileModal() {
	const { profile, setProfile } = useOutletContext();
	const navigate = useNavigate();

	const [name, setName] = useState(profile.name);
	const [username, setUsername] = useState(profile.username);
	const [bio, setBio] = useState(profile.bio);
	const [school, setSchool] = useState(profile.school);

	function closeModal() {
		navigate("/profile", { replace: true });
	}

	function handleSave(event) {
		event.preventDefault()

		setProfile({
			...profile,
			name,
			username,
			bio,
			school
		})

		closeModal()
	}

	return createPortal(
		<div className="modal-overlay">
			<div className="modal-panel">

				<header className="modal-header">
					<h2 id="edit-profile-title">Edit profile</h2>

					<button type='button' replace className="modal-close" onClick={closeModal}>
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
						value={name}
						onChange={event => setName(event.target.value)}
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

					<Input
						id="profile-school"
						label="School"
						value={school}
						onChange={event => setSchool(event.target.value)}
					/>

					<div className="modal-actions">
						<Button variant="secondary" onClick={closeModal}>
							Cancel
						</Button>

						<Button type="submit">
							Save changes
						</Button>
					</div>

				</form>

			</div>
		</div>
		, document.body
	);
}

export default EditProfileModal;