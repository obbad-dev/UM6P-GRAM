import PageHeader from '../components/PageHeader'
import ContentLayout from '../components/ContentLayout'
import { Link, Outlet } from 'react-router-dom'
import { Pencil } from 'lucide-react';
import { useState, useContext, useEffect } from 'react';
import PostCard from '../components/PostCard';
import { AuthContext } from '../context/AuthContext';
import { getInitials } from '../utils/getInitials'
import Avatar from '../components/Avatar'

const initialPosts = []

export default function Profile() {

  const [posts, setPosts] = useState(initialPosts);

  const { user } = useContext(AuthContext);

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
          <section className="overflow-hidden bg-white border border-[#e5e7e6] rounded-xl">
            <div className="h-[150px] bg-[#e8d8c5]" />

            <div className="px-6 pb-4">
              <div className="flex items-center justify-between">
                {/* <span className="
                  grid place-items-center size-[88px] -mt-8 border-[5px] border-white rounded-full
                  bg-[#f5e1d4] text-[#945b3e] text-[24px] font-bold
                ">{getInitials(user.fullName)}</span> */}
                <Avatar
                  user={user}
                  className=" size-[88px] -mt-8 border-[5px] border-white bg-[#f5e1d4] text-[#945b3e] text-[24px] font-bold"
                />

                <Link to="edit" className="
                  flex items-center gap-2 py-[9px] px-4 bg-white border border-[#dedfdd] rounded-lg
                  text-[#343a36] font-semibold text-[13px] cursor-pointer transition-[background-color]
                  duration-150 ease-[ease] no-underline hover:bg-[#f5f6f5]
                ">
                  <Pencil size={15} aria-hidden="true" />
                  Edit profile
                </Link>
              </div>

              <h2 className="mt-4 mb-1 text-[24px] font-bold text-[#252927]">{user.name}</h2>
              <p className="m-0 text-[13px] text-[#747975]">@{user.username}</p>
              <p className="mt-4 mb-2 text-[14px] leading-[1.6] text-[#343a36]">{user.bio}</p>
              <p className="m-0 text-[13px] text-[#69716c]">{user.school}</p>
              <div className="
                flex items-center gap-6 border-t border-[#e5e7e6] mt-5 pt-4 [&_strong]:text-[15px]
                [&_strong]:font-semibold [&_strong]:text-[#252927] [&_span]:text-[13px]
                [&_span]:font-normal [&_span]:text-[#747975]
              ">
                <span><strong>{user.postsCount}</strong> posts</span>
                <span><strong>{user.friendsCount}</strong> friends</span>
              </div>
            </div>
          </section>

          <h2 className="mt-6 mb-4 text-[18px] font-semibold text-[#252927]">Your moments</h2>

          <div className="flex flex-col gap-[18px]">
            {
              posts.slice(0, 3).map(post => (
                <PostCard key={post.id} post={post} onLike={handleLike} onDelete={handleDelete} onUpdate={handleUpdate} />
              ))
            }
            {posts.length === 0 && user.postsCount === 0 && (
              <div className="bg-white border border-[#e5e7e6] rounded-xl p-10 text-center">
                <p className="text-[15px] font-semibold text-[#252927]">
                  No moments yet.
                </p>

                <p className="mt-2 text-[13px] text-[#747975]">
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
