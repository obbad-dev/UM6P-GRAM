import { getInitials } from "../utils/getInitials";

function Avatar({ user, className = '' }) {

	return (
		<span className={`grid place-items-center shrink-0 rounded-full overflow-hidden ${className}`}>
			{
				user?.profileImage ? (
					<img src={`/media/${user.profileImage.storageKey}`} className="w-full h-full object-cover" />
				) : (
					getInitials(user.fullName)
				)

			}
		</span>
	)
}

export default Avatar;