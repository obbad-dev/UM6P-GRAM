import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import AuthLayout from './components/AuthLayout'
import CampusLayout from './components/CampusLayout'
import GuestRoute from './components/GuestRoute'
import ProtectedRoute from './components/ProtectedRoute'
import EditProfileModal from './components/EditProfileModal'

import Login from './pages/login'
import Register from './pages/register'
import Feed from './pages/feed'
import Profile from './pages/profile'
import Friends from './pages/friends'
import CreatePost from './pages/CreatePost'
import Messages from './pages/messages'

function App() {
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
            <Route path="/feed" element={<Feed />} />
            <Route path="/friends" element={<Friends />} />
            <Route path="/messages" element={<Messages />} />

            <Route path="/profile" element={<Profile />}>
              <Route path="edit" element={<EditProfileModal />} />
            </Route>

            <Route path="/posts/new" element={<CreatePost />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App