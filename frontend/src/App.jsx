import { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import AuthLayout from './components/AuthLayout'
import CampusLayout from './components/CampusLayout'
import GuestRoute from './components/GuestRoute'
import ProtectedRoute from './components/ProtectedRoute'
import PageHeader from './components/PageHeader'
import EditProfileModal from './components/EditProfileModal'

import Login from './pages/login'
import Register from './pages/register'
import Feed from './pages/feed'
import Profile from './pages/profile'
import Friends from './pages/friends'
import CreatePost from './pages/CreatePost'
import Messages from './pages/messages'



function App() {
 const [posts, setPosts] = useState([])

  function publishPost(caption, image) {
    const newPost = {
      id: crypto.randomUUID(),
      author: 'You',
      initials: 'Y',
      username: 'you',
      location: 'UM6P · Rabat',
      category: 'Campus life',
      hoursAgo: 0,
      caption,
      image,
      imageAlt: 'Photo shared on UM6PGram',
      likes: 0,
      liked: false,
    }

    setPosts((currentPosts) => [newPost, ...currentPosts])
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<GuestRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<CampusLayout />}>
            <Route
              path="/feed"
              element={<Feed posts={posts} setPosts={setPosts} />}
            />
            <Route path="/friends" element={<Friends />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/profile" element={<Profile />}>
              <Route path="edit" element={<EditProfileModal />}/>
            </Route>
            <Route path="/posts/new" element={<CreatePost />}/>
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App