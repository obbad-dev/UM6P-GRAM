import { Heart } from 'lucide-react'
import { likePost, unlikePost } from '../api/posts'
import { useState } from 'react'

export default function PostCard({ post }) {
  const [liked, setLiked] = useState(false)
  const authorName = post.author?.fullName || post.author || 'Unknown'
  const content = post.content || post.caption

  async function handleLike() {
    try {
      if (liked)
        await unlikePost(post.id)
      else
        await likePost(post.id)

      setLiked(!liked)
    } catch (error) {
      console.error(error)
    }
  }
  return (
    <article className="overflow-hidden border border-[#e5e7e6] rounded-xl bg-white">

      <header className="flex items-center gap-2 py-3.5 px-4 text-[13px]">

        <span className="grid flex-[0_0_36px] h-9 place-items-center rounded-full bg-[#e1ebe4] text-[#365445] font-semibold">
          {authorName.slice(0, 2).toUpperCase()}
        </span>

        <div className="flex-1">
          <strong>{authorName}</strong>

          <small className="text-[#656b67] text-[11px]">
            {' · '}{post.createdAt
              ? new Date(post.createdAt).toLocaleDateString()
              : `${post.hoursAgo}h ago`}
          </small>
        </div>

        <span className="text-[#656b67] text-[11px] py-1 px-2 border rounded-md">
          {post.author?.school || 'UM6P'}
        </span>

      </header>

      <div className="flex flex-col gap-2.5 py-3.5 px-4 text-[13px]">

        {content && (
          <p className="m-0 py-3 px-3.5 border rounded-lg bg-[#f8f9f8] text-[14px] whitespace-pre-wrap wrap-anywhere">
            {content}
          </p>
        )}

        <button
          type="button"
          onClick={handleLike}
          className="text-[#b84a2d] self-start cursor-pointer"
        >
          <Heart size={20} fill={liked ? 'currentColor' : 'none'} />
        </button>

      </div>

    </article>
  )
}