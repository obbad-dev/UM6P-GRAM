import { useState, useContext } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import Input from './Input'
import Button from './Button'
import { AuthContext } from '../context/AuthContext'
import { schools } from '../constants/school'
import Avatar from './Avatar'


function EditProfileModal() {
	const { user, setUser } = useContext(AuthContext);
	const navigate = useNavigate();

	const [fullName, setFullName] = useState(user.fullName);
	const [username, setUsername] = useState(user.username);
	const [bio, setBio] = useState(user.bio ?? '');
	const [school, setSchool] = useState(user.school);

	const [isSubmitting, setIsSubmitting] = useState(false);
	const [message, setMessage] = useState('');

	const [profileImage, setProfileImage] = useState(null);

	function closeModal() {
		navigate('/profile', { replace: true })
	}

	async function handleSave(event) {
		event.preventDefault()

		if (isSubmitting)
			return;

		setIsSubmitting(true);
		setMessage('');

		try {

			const formData = new FormData();

			formData.append('fullName', fullName);
			formData.append('username', username);
			formData.append('school', school);
			formData.append('bio', bio);

			if (profileImage)
				formData.append('profileImage', profileImage);

			const response = await fetch('/api/users/me', {
				method: 'PATCH',
				body: formData
			});

			if (!response.ok) {
				const data = await response.json().catch(() => ({}));

				const error = Array.isArray(data.message)
					? data.message.join(' ')
					: data.message;

				setMessage(error || `Update failed (${response.status}).`);
				return;
			}


			const data = await response.json();

			setUser(current => ({
				...current,
				...data,
				bio
			}));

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
		<div className="fixed inset-0 z-[1000] bg-black/40 backdrop-blur-[3px] flex items-center justify-center p-5">
			<div className="w-full max-w-[480px] max-h-[90vh] overflow-y-auto box-border p-6 bg-white border border-[#e5e7e6] rounded-xl shadow-[0_16px_48px_rgba(0,0,0,0.12)]">
				<header className="flex items-center justify-between gap-4">
					<h2
						className="m-0 text-[20px] font-semibold text-[#252927] tracking-[-0.5px]"
						id="edit-profile-title"
					>
						Edit profile
					</h2>

					<button
						type="button"
						replace
						className="grid place-items-center size-8 rounded-md text-[#69716c] no-underline transition-[background-color] duration-150 ease-[ease] hover:bg-[#f5f6f5] border-none bg-transparent cursor-pointer"
						onClick={closeModal}
						disabled={isSubmitting}
					>
						<X size={20} />
					</button>
				</header>

				<p className="mt-2 mb-6 text-[13px] text-[#747975] leading-[1.5]">
					Make your profile feel more like you.
				</p>
				<div className="flex flex-col gap-[9px]">
					<label
						htmlFor="profile-image"
						className="text-[13px] font-semibold text-[#242830]"
					>
						Profile picture
					</label>

					<input
						id="profile-image"
						type="file"
						accept="image/jpeg,image/png"
						onChange={event => setProfileImage(event.target.files[0] ?? null)}
						className="
            w-full text-[13px] text-[#747975]
            file:mr-3 file:py-2.5 file:px-4
            file:border file:border-[#edc4b6]
            file:rounded-lg file:bg-[#fff0e9]
            file:text-[#a33d24] file:font-semibold
            file:cursor-pointer file:hover:bg-[#ffe2d5]
        "
					/>

					<small className="text-[11px] text-[#747975]">
						JPG or PNG
					</small>
				</div>

				<form className="flex flex-col gap-[18px]" onSubmit={handleSave}>
					<Input
						id="profile-name"
						label="Full name"
						value={fullName}
						onChange={(event) => setFullName(event.target.value)}
						required
					/>

					<Input
						id="profile-username"
						label="Username"
						value={username}
						onChange={(event) => setUsername(event.target.value)}
						required
					/>

					<div className="flex flex-col gap-[9px]">
						<label
							className="text-[13px] font-semibold text-[#242830]"
							htmlFor="profile-bio"
						>
							Biography
						</label>

						<textarea
							className="w-full box-border py-3 px-[15px] border border-[#dedede] rounded-lg [font-family:inherit] text-[14px] leading-[1.6] text-[#242830] resize-y outline-none transition-[border-color] duration-150 ease-[ease] focus:border-[#ed5b35]"
							id="profile-bio"
							value={bio}
							onChange={(event) => setBio(event.target.value)}
							placeholder="Tell us a little about yourself..."
							rows={4}
							maxLength={250}
						/>

						<small className="text-right text-[11px] text-[#747975]">
							{bio.length}/250
						</small>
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

					<div className="flex justify-end gap-3 pt-[18px] border-t border-[#e5e7e6]">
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

export default EditProfileModal
