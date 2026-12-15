import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { X } from 'lucide-react'
import Input from './Input'
import Button from './Button'

function EditProfileModal() {
  const { profile, setProfile } = useOutletContext()
  const navigate = useNavigate()

  const [name, setName] = useState(profile.name)
  const [username, setUsername] = useState(profile.username)
  const [bio, setBio] = useState(profile.bio)
  const [school, setSchool] = useState(profile.school)

  function closeModal() {
    navigate('/profile', { replace: true })
  }

  function handleSave(event) {
    event.preventDefault()

    setProfile({
      ...profile,
      name,
      username,
      bio,
      school,
    })

    closeModal()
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
          >
            <X size={20} />
          </button>
        </header>

        <p className="mt-2 mb-6 text-[13px] text-[#747975] leading-[1.5]">
          Make your profile feel more like you.
        </p>

        <form className="flex flex-col gap-[18px]" onSubmit={handleSave}>
          <Input
            id="profile-name"
            label="Full name"
            value={name}
            onChange={(event) => setName(event.target.value)}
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

          <Input
            id="profile-school"
            label="School"
            value={school}
            onChange={(event) => setSchool(event.target.value)}
          />

          <div className="flex justify-end gap-3 pt-[18px] border-t border-[#e5e7e6]">
            <Button variant="secondary" onClick={closeModal}>
              Cancel
            </Button>

            <Button type="submit">Save changes</Button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}

export default EditProfileModal
