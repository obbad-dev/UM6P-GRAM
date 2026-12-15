import { Heart, MapPin } from 'lucide-react'

export default function PostCard({ post, onLike }) {
  return (
    <article className="overflow-hidden border border-[#e5e7e6] rounded-xl bg-white">
      <header className="flex items-center gap-2 py-3.5 px-4 text-[13px]">
        <span className="
          grid flex-[0_0_36px] h-9 place-items-center rounded-full bg-[#e1ebe4] text-[#365445]
          font-semibold
        " aria-hidden="true">
          {post.initials}
        </span>

        <div className="
          flex-1 [&_small]:text-[#656b67] [&_small]:text-[11px] [&_p]:text-[#656b67] [&_p]:text-[11px]
          [&_p]:flex [&_p]:items-center [&_p]:gap-[3px] [&_p]:mt-1 [&_p]:mb-0
        ">
          <strong>{post.author}</strong>
          <small> · {post.hoursAgo} hours ago</small>
          <p>
            <MapPin size={12} aria-hidden="true" />
            {post.location}
          </p>
        </div>

        <span className="text-[#656b67] text-[11px] py-1 px-[7px] border border-[#e5e7e6] rounded-md">{post.category}</span>
      </header>

      {post.image && (
        <img className="block w-full aspect-[14/9] object-cover" src={post.image} alt={post.imageAlt} />
      )}

      <div className="flex flex-col gap-2.5 py-3.5 px-4 text-[13px]">
        {post.caption?.trim() && (
          <p className="
            m-0 py-3 px-3.5 border border-[#dedfdd] rounded-lg bg-[#f8f9f8] text-[#252927] text-[14px]
            leading-[1.6] whitespace-pre-wrap wrap-anywhere
          ">{post.caption}</p>
        )}

        <button
          type="button"
          className="
            flex items-center gap-2 min-h-9 px-1 py-0 border-0 bg-transparent text-[#b84a2d]
            [font:inherit] cursor-pointer self-start
          "
          aria-label={`Like post by ${post.author}`}
          aria-pressed={post.liked}
          onClick={() => onLike(post.id)}
        >
          <Heart
            size={20}
            fill={post.liked ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
          {post.likes}
        </button>
      </div>
    </article>
  )
}
