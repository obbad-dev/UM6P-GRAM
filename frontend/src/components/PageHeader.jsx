import { useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import Button from './Button'

export default function PageHeader({ title, subtitle, showCreatePost = true }) {
  const navigate = useNavigate()

  return (
    <header className="
    flex items-center justify-between gap-3 min-h-20 p-4
    bg-white border-b border-border
    md:gap-5 md:min-h-24 md:py-5 md:pr-8
    md:pl-[max(24px,calc((100%_-_1000px)/2))]
    ">

      <div className="
        [&_h1]:m-0 [&_h1]:text-heading [&_h1]:text-[22px] [&_h1]:leading-[1.2] [&_h1]:tracking-[-0.7px]
        [&_p]:mt-1.5 [&_p]:mb-0 [&_p]:text-muted [&_p]:text-[12px]
      ">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>

      <div className="flex items-center gap-5 shrink-0">
        {showCreatePost && (
          <Button
            className="min-h-[42px]! py-2.5! px-3! md:px-[17px]! gap-2! text-[13px]!"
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
