import { Heart, MapPin } from 'lucide-react'

export default function PostCard({ post, onLike }) {
  return (
    <article className="feed-card">
      <header className="feed-card-header">
        <span className="feed-avatar" aria-hidden="true">
          {post.initials}
        </span>

        <div className="feed-author">
          <strong>{post.author}</strong>
          <small> · {post.hoursAgo} hours ago</small>
          <p>
            <MapPin size={12} aria-hidden="true" />
            {post.location}
          </p>
        </div>

        <span className="feed-tag">{post.category}</span>
      </header>

      {post.image && (
        <img className="feed-photo" src={post.image} alt={post.imageAlt} />
      )}

      <div className="feed-card-body">
        {post.caption?.trim() && (
          <p className="feed-caption">{post.caption}</p>
        )}

        <button
          type="button"
          className="feed-like"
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
