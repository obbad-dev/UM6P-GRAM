import PageHeader from '../components/PageHeader'
import ContentLayout from '../components/ContentLayout'
import { Link, Outlet } from 'react-router-dom'
import { Pencil } from 'lucide-react';
import { useState, useContext } from 'react';
import './profile.css'
import PostCard from '../components/PostCard';
import campusPhoto from '../assets/campus-photo.jpg'
import { AuthContext } from '../context/AuthContext';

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

  function getInitials(name) {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(word => word.charAt(0).toUpperCase())
      .join('')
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
                <span className="profile-avatar">{getInitials(user.fullName)}</span>
                <Link to="edit" className='profile-edit'>
                  <Pencil size={15} aria-hidden="true" />
                  Edit profile
                </Link>
              </div>

              <h2 className='profile-name'>{user.fullName}</h2>
              <p className='profile-username'>@{user.username}</p>
              <p className='profile-bio'>{user.bio || "No Bio yet."}</p>
              <p className='profile-school'>{user.school === 'SCHOOL_1337' ? '1337' : user.school}</p>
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

      <Outlet />
    </>
  )
}