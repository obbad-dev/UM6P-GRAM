import { useState } from 'react'
import PageHeader from '../components/PageHeader'
import ContentLayout from '../components/ContentLayout'
import FeedControls from '../components/FeedControls'
import PostCard from '../components/PostCard'
import './feed.css'

export default function Feed({ posts, setPosts }) {
  const [sort, setSort] = useState('latest')

  function handleLike(id) {
    setPosts((currentPosts) =>
      currentPosts.map((post) => {
        if (post.id !== id) return post

        return {
          ...post,
          liked: !post.liked,
          likes: post.likes + (post.liked ? -1 : 1),
        }
      })
    )
  }

  const sortedPosts = [...posts].sort((a, b) =>
    sort === 'latest' ? a.hoursAgo - b.hoursAgo : b.hoursAgo - a.hoursAgo
  )

  return (
    <>
      <PageHeader
        title="Campus feed"
        subtitle="A little of everything, from everyone."
      />

      <ContentLayout className="feed-container">
        <section className="feed-column" aria-label="Campus posts">
          <FeedControls sort={sort} onSortChange={setSort} />

          {sortedPosts.map((post) => (
            <PostCard key={post.id} post={post} onLike={handleLike} />
          ))}

          {sortedPosts.length === 0 && <p role="status">No posts yet.</p>}
        </section>
      </ContentLayout>
    </>
  )
}