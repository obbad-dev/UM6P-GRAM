import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import ContentLayout from '../components/ContentLayout'
import Button from '../components/Button'
import './create-post.css'

export default function CreatePost({ onPublish }) {
  const [text, setText] = useState('')
  const [image, setImage] = useState('')
  const [isReading, setIsReading] = useState(false)
  const [error, setError] = useState('')

  const fileInput = useRef(null)
  const navigate = useNavigate()

  function handlePhotoChange(event) {
    const file = event.target.files[0]

    setImage('')
    setError('')

    if (!file) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please choose a JPG, PNG, or WebP photo.')
      event.target.value = ''
      return
    }

    const reader = new FileReader()
    setIsReading(true)

    reader.onload = () => setImage(reader.result)
    reader.onerror = () => {
      setError('Could not read this photo. Please choose it again.')
      if (fileInput.current) fileInput.current.value = ''
    }
    reader.onloadend = () => setIsReading(false)

    reader.readAsDataURL(file)
  }

  function removePhoto() {
    setImage('')
    fileInput.current.value = ''
  }

  function handleSubmit(event) {
    event.preventDefault()

    const caption = text.trim()
    if (isReading || (!caption && !image)) return

    onPublish(caption, image)
    navigate('/feed')
  }

  return (
    <>
      <PageHeader title="Create a post" showCreatePost={false} />

      <div className="create-post-page">
        <ContentLayout>
          <form className="create-post-form" onSubmit={handleSubmit}>
            <label htmlFor="post-text">What’s happening on campus?</label>
            <textarea
              id="post-text"
              rows={5}
              placeholder="Share something with your campus..."
              value={text}
              onChange={(event) => setText(event.target.value)}
            />

            <label htmlFor="post-photo">Add a photo</label>
            <input
              ref={fileInput}
              id="post-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              disabled={isReading}
            />

            {isReading && <p role="status">Loading photo…</p>}
            {error && <p role="alert">{error}</p>}

            {image && (
              <div className="create-post-preview">
                <img src={image} alt="Selected photo preview" />
                <Button type="button" variant="secondary" onClick={removePhoto}>
                  Remove photo
                </Button>
              </div>
            )}

            <div className="create-post-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate('/feed')}
              >
                Cancel
              </Button>

              <Button type="submit" disabled={isReading || (!text.trim() && !image)}>
                Publish
              </Button>
            </div>
          </form>
        </ContentLayout>
      </div>
    </>
  )
}