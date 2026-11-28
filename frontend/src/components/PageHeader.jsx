import { useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import Button from './Button'
import './PageHeader.css'

export default function PageHeader({ title, subtitle, showCreatePost = true }) {
  const navigate = useNavigate()

  return (
    <header className="page-header">
      <div className="page-header-text">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>

      <div className="page-header-actions">
        <span className="page-header-demo">Frontend demo</span>

        {showCreatePost && (
          <Button
            className="page-header-create"
            onClick={() => navigate('/posts/new')}
          >
            <Plus size={16} aria-hidden="true" />
            Create post
          </Button>
        )}
      </div>
    </header>
  )
}