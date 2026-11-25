import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import AuthLayout from './components/AuthLayout'
import Login from './pages/login'
import './App.css'

function App() {
  return (
    <BrowserRouter>

      <Routes>

        <Route element={<AuthLayout />}>

          <Route
            path="/"
            element={<Navigate to="/login" replace />}
          />

          <Route
            path="/login"
            element={<Login />}
          />

        </Route>

      </Routes>

    </BrowserRouter>
  )
}

export default App