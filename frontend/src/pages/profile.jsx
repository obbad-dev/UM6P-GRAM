import PageHeader from '../components/PageHeader'
import ContentLayout from '../components/ContentLayout'
import { Link, Outlet } from 'react-router-dom'
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import PostCard from '../components/PostCard';
import campusPhoto from '../assets/campus-photo.jpg'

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

export default function Profile() {

  const [posts, setPosts] = useState(initialPosts);

  const [profile, setProfile] = useState({
    name: 'Yassine Amrani',
    username: 'yassine.amrani',
    bio: 'Computer science, good coffee & campus sunsets.',
    school: 'School of Computer Science · UM6P'
  })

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
                <span className="
                  grid place-items-center size-[88px] -mt-8 border-[5px] border-white rounded-full
                  bg-[#f5e1d4] text-[#945b3e] text-[24px] font-bold
                ">YA</span>
                <Link to="edit" className="
                  flex items-center gap-2 py-[9px] px-4 bg-white border border-[#dedfdd] rounded-lg
                  text-[#343a36] font-semibold text-[13px] cursor-pointer transition-[background-color]
                  duration-150 ease-[ease] no-underline hover:bg-[#f5f6f5]
                ">
                  <Pencil size={15} aria-hidden="true" />
                  Edit profile
                </Link>
              </div>

              <h2 className="mt-4 mb-1 text-[24px] font-bold text-[#252927]">{profile.name}</h2>
              <p className="m-0 text-[13px] text-[#747975]">@{profile.username}</p>
              <p className="mt-4 mb-2 text-[14px] leading-[1.6] text-[#343a36]">{profile.bio}</p>
              <p className="m-0 text-[13px] text-[#69716c]">{profile.school}</p>
              <div className="
                flex items-center gap-6 border-t border-[#e5e7e6] mt-5 pt-4 [&_strong]:text-[15px]
                [&_strong]:font-semibold [&_strong]:text-[#252927] [&_span]:text-[13px]
                [&_span]:font-normal [&_span]:text-[#747975]
              ">
                <span><strong>{posts.length}</strong> posts</span>
                <span><strong>3</strong> friends</span>
              </div>
            </div>
          </section>

          <h2 className="mt-6 mb-4 text-[18px] font-semibold text-[#252927]">Your moments</h2>

          <div className="flex flex-col gap-[18px]">
            {
              posts.map(post => (
                <PostCard key={post.id} post={post} onLike={handleLike} />
              ))
            }
          </div>

        </div>
      </ContentLayout>

      <Outlet context={{ profile, setProfile }} />
    </>
  )
}
