import { useState } from 'react'
import PageHeader from '../components/PageHeader'
import FeedControls from '../components/FeedControls'
import PostCard from '../components/PostCard'
import campusPhoto from '../assets/campus-photo.jpg'
import ContentLayout from '../components/ContentLayout'
import './feed.css'

const initialPosts = [
  {
    id: 1,
    author: 'Aya Benali',
    initials: 'AB',
    username: 'aya.benali',
    location: 'UM6P · Rabat',
    category: 'Campus life',
    hoursAgo: 2,
    image: campusPhoto,
    imageAlt: 'UM6P campus buildings',
    caption: 'A little reminder to look up on your way to class. Our campus never gets old. ☀️',
    likes: 129,
    liked: false,
  },
  {
    id: 2,
    author: 'Omar El Fassi',
    initials: 'OE',
    username: 'omar.elfassi',
    location: 'Campus gardens',
    category: 'Study',
    hoursAgo: 4,
    caption: 'The best study break? A little fresh air with good company.',
    likes: 84,
    liked: false,
  },
]

export default function Feed() {
  const [posts, setPosts] = useState(initialPosts)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState('latest')

  function handleLike(id) {
    setPosts((currentPosts) => currentPosts.map((post) => {
      if (post.id !== id) return post

      return {
        ...post,
        liked: !post.liked,
        likes: post.likes + (post.liked ? -1 : 1),
      }
    }))
  }

  const query = search.trim().toLowerCase()

  const visiblePosts = posts.filter((post) => {
    const text = [post.author, post.username, post.caption, post.location]
      .join(' ')
      .toLowerCase()

    return text.includes(query) && (!category || post.category === category)
  })

  visiblePosts.sort((a, b) => (
    sort === 'latest' ? a.hoursAgo - b.hoursAgo : b.hoursAgo - a.hoursAgo
  ))

  return (
    <>
      <PageHeader
        title="Campus feed"
        subtitle="A little of everything, from everyone."
      />

      <ContentLayout className="feed-container">
        <section className="feed-column" aria-label="Campus posts">
          <FeedControls
            search={search}
            onSearchChange={setSearch}
            category={category}
            onCategoryChange={setCategory}
            sort={sort}
            onSortChange={setSort}
          />

          {visiblePosts.map((post) => (
            <PostCard key={post.id} post={post} onLike={handleLike} />
          ))}

          {visiblePosts.length === 0 && (
            <p role="status">No posts match your search or filter.</p>
          )}
        </section>
      </ContentLayout>
    </>
  )
}