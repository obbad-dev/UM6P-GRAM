import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import AuthLayout from './components/AuthLayout'
import Login from './pages/login'
import Register from './pages/register'
import PageHeader from './components/PageHeader'
import Feed from './pages/feed'
import Profile from './pages/profile'
import Friends from './pages/friends'
import CampusLayout from './components/CampusLayout'
import ProtectedRoute from './components/ProtectedRoute'
import GuestRoute from './components/GuestRoute'
import EditProfileModal from './components/EditProfileModal'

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
            <Route path="/messages" element={<PageHeader title="Messages" />} />
            <Route path="/profile" element={<Profile />}>
              <Route path="edit" element={<EditProfileModal />}/>
            </Route>
            <Route path="/posts/new" element={<PageHeader title="Create a post" showCreatePost={false} />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App