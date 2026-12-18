import PageHeader from '../components/PageHeader'
import ContentLayout from '../components/ContentLayout'
import { Link, Outlet } from 'react-router-dom'
import { Pencil } from 'lucide-react';
import { useState, useContext, useEffect } from 'react';
import PostCard from '../components/PostCard';
import { AuthContext } from '../context/AuthContext';
import Avatar from '../components/Avatar'

const initialPosts = []

export default function Profile() {

  const [posts, setPosts] = useState(initialPosts);
  const [error, setError] = useState('');

  const { user } = useContext(AuthContext);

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

  useEffect(() => {
    async function getUserPosts() {
      try {
        const response = await fetch("/api/posts/me");

        if (!response.ok)
          throw new Error(`Couldn't fetch posts ${response.status}`);

        const data = await response.json()

        setPosts(data.items)
      }
      catch (error) {
        setError(error.message);
      }
    }

    getUserPosts();
  }, [])

  return (
    <>
      <PageHeader
        title="Profile"
        subtitle="A little corner of campus, all yours."
      />

      <ContentLayout>
        <div className="w-full max-w-[820px]">
          <section className="overflow-hidden bg-white border border-border rounded-xl">
            <div className="h-[150px] bg-cover" />

            <div className="px-6 pb-4">
              <div className="flex items-center justify-between">
                <Avatar
                  user={user}
                  className=" size-[88px] -mt-8 border-[5px] border-white bg-peach-bg text-peach-ink text-[24px] font-bold"
                />

                <Link to="edit" className="
                  flex items-center gap-2 py-[9px] px-4 bg-white border border-control-line rounded-lg
                  text-copy font-semibold text-[13px] cursor-pointer transition-[background-color]
                  duration-150 ease-[ease] no-underline hover:bg-row-hover
                ">
                  <Pencil size={15} aria-hidden="true" />
                  Edit profile
                </Link>
              </div>

              <h2 className="mt-4 mb-1 text-[24px] font-bold text-heading">{user.fullName}</h2>
              <p className="m-0 text-[13px] text-muted">@{user.username}</p>
              <p className="mt-4 mb-2 text-[14px] leading-[1.6] text-copy">{user.bio}</p>
              <p className="m-0 text-[13px] text-caption">{user.school}</p>
              <div className="
                flex items-center gap-6 border-t border-border mt-5 pt-4 [&_strong]:text-[15px]
                [&_strong]:font-semibold [&_strong]:text-heading [&_span]:text-[13px]
                [&_span]:font-normal [&_span]:text-muted
              ">
                <span><strong>{user.postsCount}</strong> posts</span>
                <span><strong>{user.friendsCount}</strong> friends</span>
              </div>
            </div>
          </section>

          <h2 className="mt-6 mb-4 text-[18px] font-semibold text-heading">Your moments</h2>

          {error && (
            <p className="text-red-700 text-[13px]">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-[18px]">
            {
              posts.slice(0, 3).map(post => (
                <PostCard key={post.id} post={post} onDelete={handleDelete} onUpdate={handleUpdate} />
              ))
            }
            {!error && posts.length === 0 && user.postsCount === 0 && (
              <div className="bg-white border border-border rounded-xl p-10 text-center">
                <p className="text-[15px] font-semibold text-heading">
                  No moments yet.
                </p>

                <p className="mt-2 text-[13px] text-muted">
                  Share your first moment with your campus.
                </p>
              </div>
            )}
          </div>

        </div>
      </ContentLayout>

      <Outlet />
    </>
  )
}
