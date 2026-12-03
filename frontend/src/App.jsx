import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import AuthLayout from './components/AuthLayout'
import Login from './pages/login'
import Register from './pages/register'
import Sidebar from './components/Sidebar'
import PageHeader from './components/PageHeader'
import ContentLayout from './components/ContentLayout'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        <Route
          element={
            <div className="campus-layout">
              <Sidebar hasUnreadMessages />

              <main className="campus-page">
                <Outlet />
              </main>
            </div>
          }
        >
          <Route
            path="/feed"
            element={
              <>
                <PageHeader
                  title="Campus feed"
                  subtitle="A little of everything, from everyone."
                />
                <ContentLayout />
              </>
            }
          />

          <Route
            path="/friends"
            element={
              <PageHeader
                title="Your people"
                subtitle="Good connections start right here."
              />
            }
          />

          <Route path="/messages" element={<PageHeader title="Messages" />} />
          <Route path="/profile" element={<PageHeader title="My profile" />} />

          <Route
            path="/posts/new"
            element={<PageHeader title="Create a post" showCreatePost={false} />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App