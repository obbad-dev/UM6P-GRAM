import { Heart, Ellipsis, Pencil, Trash2 } from 'lucide-react'
import { likePost, unlikePost, deletePost, updatePost, getPost } from '../api/posts'
import { useState, useContext } from 'react'
import { AuthContext } from '../context/AuthContext'
import Avatar from './Avatar'

export default function PostCard({ post, onLike, onDelete, onUpdate }) {
  const liked = post.isLiked ?? post.liked ?? false
  const likesCount = post.likesCount ?? post.likes ?? 0
  const [isEditing, setIsEditing] = useState(false)
  const [editContent, setEditContent] = useState('')

  const { user, setUser } = useContext(AuthContext)

  const authorName = typeof post.author === 'string'
    ? post.author
    : post.author?.fullName || 'Unknown'

  const content = post.content ?? post.caption
  const isOwner = user != null && user.id === post.author?.id

  async function handleLike() {
    if (onLike) {
      onLike(post.id)
      return
    }

    try {
      if (liked)
        await unlikePost(post.id)
      else
        await likePost(post.id)
      const updatedPost = await getPost(post.id)

      onUpdate(updatedPost)
    } catch (error) {
      console.error(error)
    }
  }

  async function handleDelete() {
    if (!window.confirm('Are you sure you want to delete this post?'))
      return

    try {
      await deletePost(post.id)

      setUser(current => ({
        ...current,
        postsCount: current.postsCount - 1
      }))

      onDelete(post.id)
    } catch (error) {
      alert(error.message)
    }
  }

  async function handleUpdate() {
    if (!editContent.trim())
      return

    try {
      const updatedPost = await updatePost(
        post.id,
        editContent.trim()
      )

      onUpdate(updatedPost)
      setIsEditing(false)
    } catch (error) {
      alert(error.message)
    }
  }

  return (
    <article className="border border-border rounded-xl bg-white">

      <header className="flex items-center gap-2 py-3.5 px-4 text-[13px]">

        <Avatar
          user={isOwner ? user : post.author}
          className="size-9 bg-green-bg text-green-ink font-semibold"
        />

        <div className="flex-1">
          <strong>{authorName}</strong>

          <small className="text-meta text-[11px]">
            {' · '}{post.createdAt
              ? new Date(post.createdAt).toLocaleDateString()
              : `${post.hoursAgo}h ago`}
          </small>
        </div>

        <span className="text-meta text-[11px] py-1 px-2 border rounded-md">
          {post.author?.school || 'UM6P'}
        </span>

        {isOwner && onDelete && onUpdate && (
          <details className="relative">

            <summary
              className="list-none cursor-pointer p-1 rounded-md hover:bg-gray-100"
              aria-label="Post options"
            >
              <Ellipsis size={20} />
            </summary>

            <div className="absolute right-0 top-full z-10 w-36 bg-white border border-gray-200 rounded-lg shadow-md">

              <button
                type="button"
                onClick={(event) => {
                  setEditContent(post.content || '')
                  setIsEditing(true)
                  event.currentTarget.closest('details')?.removeAttribute('open')
                }}
                className="flex items-center gap-2 w-full p-3 hover:bg-gray-100 cursor-pointer"
              >
                <Pencil size={15} />
                Edit post
              </button>

              <button
                type="button"
                onClick={handleDelete}
                className="flex items-center gap-2 w-full p-3 text-red-600 hover:bg-gray-100 cursor-pointer"
              >
                <Trash2 size={15} />
                Delete post
              </button>

            </div>
          </details>
        )}

      </header>

      <div className="flex flex-col gap-2.5 py-3.5 px-4 text-[13px]">

        {isEditing ? (
          <div className="flex flex-col gap-3">

            <textarea
              className="w-full p-3 border border-gray-300 rounded-lg"
              rows={4}
              value={editContent}
              onChange={(event) => setEditContent(event.target.value)}
            />

            <div className="flex justify-end gap-2">

              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleUpdate}
                disabled={!editContent.trim()}
                className="px-4 py-2 bg-primary text-white rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Save
              </button>

            </div>
          </div>
        ) : (
          content && (
            <p className="text-sm whitespace-pre-wrap wrap-anywhere">
              {content}
            </p>
          )
        )}

        {post.upload && (
          post.upload.mimeType === 'application/pdf' ? (
            <iframe
              src={`/media/${post.upload.storageKey}`}
              title="PDF preview"
              className="w-full h-[400px] rounded-lg"
            />
          ) : (
            <img
              src={`/media/${post.upload.storageKey}`}
              alt="Post image"
              className="w-full max-h-[500px] object-contain rounded-lg"
            />
          )
        )}

        <button
          type="button"
          onClick={handleLike}
          className="flex items-center gap-2 text-like self-start cursor-pointer"
          aria-label="Toggle like"
          aria-pressed={liked}
        >
          <Heart
            size={20}
            fill={liked ? 'currentColor' : 'none'}
          />
          <span>{likesCount}</span>
        </button>


      </div>

    </article>
  )
}