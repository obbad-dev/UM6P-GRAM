import PageHeader from '../components/PageHeader'
import ContentLayout from '../components/ContentLayout'
import { Link, Outlet } from 'react-router-dom'
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import './profile.css'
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
        <div className="profile-column">
          <section className="profile-card">
            <div className="profile-cover" />

            <div className="profile-details">
              <div className="profile-actions">
                <span className="profile-avatar">YA</span>
                <Link to="edit" className='profile-edit'>
                  <Pencil size={15} aria-hidden="true" />
                  Edit profile
                </Link>
              </div>

              <h2 className='profile-name'>{profile.name}</h2>
              <p className='profile-username'>@{profile.username}</p>
              <p className='profile-bio'>{profile.bio}</p>
              <p className='profile-school'>{profile.school}</p>
              <div className='profile-stats'>
                <span><strong>{posts.length}</strong> posts</span>
                <span><strong>3</strong> friends</span>
              </div>
            </div>
          </section>

          <h2 className='profile-moments-title'>Your moments</h2>

          <div className='profile-moments-list'>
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