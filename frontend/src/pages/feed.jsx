import { useState, useEffect } from 'react'
import PageHeader from '../components/PageHeader'
import ContentLayout from '../components/ContentLayout'
import PostCard from '../components/PostCard'
import { getPosts } from '../api/posts'

export default function Feed() {
  const [posts, setPosts] = useState([])

  useEffect(() => {
    async function loadPosts() {
      try {
        const data = await getPosts()
        setPosts(data)
      } catch (error) {
        console.error(error)
      }
    }

    loadPosts()
  }, [])

  function handleDelete(id) {
    setPosts(currentPosts =>
      currentPosts.filter(post => post.id !== id)
    )
  }

  function handleUpdate(updatedPost) {
    setPosts(currentPosts =>
      currentPosts.map(post =>
        post.id === updatedPost.id ? updatedPost : post
      )
    )
  }

  return (
    <>
      <PageHeader
        title="Campus feed"
        subtitle="A little of everything, from everyone."
      />

      <ContentLayout>
        <section className="grid gap-[18px] w-full max-w-[820px] text-[#252927]" aria-label="Campus posts">
          <div className="
            flex items-center gap-2 justify-between pb-3.5 border-b border-[#e5e7e6] [&_h2]:m-0
            [&_h2]:text-[16px]
          ">
            <h2>Around UM6P</h2>
          </div>
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onDelete={handleDelete}
              onUpdate={handleUpdate}
            />
          ))}

          {posts.length === 0 && <p role="status">No posts yet.</p>}
        </section>
      </ContentLayout>
    </>
  )
}
