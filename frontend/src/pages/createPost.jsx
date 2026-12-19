import { useRef, useState, useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import ContentLayout from '../components/ContentLayout'
import Button from '../components/Button'
import { createPost } from '../api/posts'
import { AuthContext } from '../context/AuthContext'

export default function CreatePost() {
  const [text, setText] = useState('')
  const [image, setImage] = useState('')
  const [isReading, setIsReading] = useState(false)
  const [error, setError] = useState('')
  const [fileType, setFileType] = useState('')
  const [progress, setProgress] = useState(0)
  const [isUploading, setIsUploading] = useState(false)

  const fileInput = useRef(null)
  const navigate = useNavigate()

  const { setUser } = useContext(AuthContext)

  function handlePhotoChange(event) {
    const file = event.target.files[0]

    setImage('')
    setError('')

    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setError('File must not exceed 5 MB.')
      event.target.value = ''
      return
    }

    if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type)) {
      setError('Please choose a JPG, PNG or PDF file.')
      event.target.value = ''
      return
    }
    setFileType(file.type)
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

  async function handleSubmit(event) {
    event.preventDefault()

    const content = text.trim()
    const file = fileInput.current.files[0]

    if (isUploading ||isReading || (!content && !file))
      return
    setIsUploading(true)
    setProgress(0)

    try {
      await createPost(content, file, setProgress)

      setUser(current => ({
        ...current,
        postsCount: current.postsCount + 1
      }))

      navigate('/feed')
    } catch (error) {
      setError(error.message)
    }
    finally {
      setIsUploading(false)
    }
  }

  return (
    <>
      <PageHeader title="Create a post" showCreatePost={false} />

      <div className="post-page">
        <ContentLayout>
          <form className="
            grid gap-4 w-full max-w-[820px] min-w-0 m-0 p-6 bg-white border border-border rounded-xl
            [&_label]:font-semibold
          " onSubmit={handleSubmit}>
            <label htmlFor="post-text">What’s happening on campus?</label>
            <textarea className="w-full p-3 border border-editor-line rounded-lg [font:inherit] resize-y"
              id="post-text"
              rows={5}
              placeholder="Share something with your campus..."
              value={text}
              onChange={(event) => setText(event.target.value)}
            />

            <label htmlFor="post-photo">Add an attachment</label>
            <input
              className="
                file:mr-3 file:py-2.5 file:px-4 file:border file:border-upload-line file:rounded-lg
                file:bg-surface file:text-action file:[font:inherit] file:font-semibold
                file:cursor-pointer enabled:file:hover:bg-surface-hover
                focus-visible:[outline:2px_solid_var(--color-accent)] focus-visible:outline-offset-[3px]
              "
              ref={fileInput}
              id="post-photo"
              type="file"
              accept="image/jpeg,image/png,application/pdf"
              onChange={handlePhotoChange}
              disabled={isReading}
            />
            <p className="text-sm text-muted">
              JPG, PNG or PDF — Max 5 MB
            </p>

            {isReading && <p role="status">Loading photo…</p>}
            {error && <p role="alert">{error}</p>}

            {image && (
              <div className="
                grid justify-items-start gap-2.5 [&_img]:block [&_img]:w-full [&_img]:max-h-[360px]
                [&_img]:object-contain [&_img]:bg-image-preview [&_img]:rounded-[10px]
              ">
                {fileType === 'application/pdf' ? (
                  <iframe
                    src={image}
                    title="PDF preview"
                    className="w-full h-96 rounded-lg"
                  />
                ) : (
                  <img src={image} alt="Selected photo preview" />
                )}
                <Button type="button" variant="secondary" onClick={removePhoto}>
                  Remove attachment
                </Button>
              </div>
            )}
            {isUploading && (
              <div>
                <p className="text-sm">
                  Uploading... {progress}%
                </p>

                <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2.5">
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate('/feed')}
              >
                Cancel
              </Button>

              <Button type="submit" disabled={isUploading ||isReading || (!text.trim() && !image)}>
                Publish
              </Button>
            </div>
          </form>
        </ContentLayout>
      </div>
    </>
  )
}
