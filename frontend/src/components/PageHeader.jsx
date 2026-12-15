import { useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import Button from './Button'

export default function PageHeader({ title, subtitle, showCreatePost = true }) {
  const navigate = useNavigate()

  return (
    <header className="
      flex items-center justify-between gap-5 min-h-24 py-5 pr-8 pl-[max(24px,calc((100%_-_1000px)/2))]
      bg-white border-b border-[#e8e8e6] [@media(max-width:640px)]:min-h-20 [@media(max-width:640px)]:p-4
      [@media(max-width:640px)]:gap-3
    ">
      <div className="
        [&_h1]:m-0 [&_h1]:text-[#252927] [&_h1]:text-[22px] [&_h1]:leading-[1.2] [&_h1]:tracking-[-0.7px]
        [&_p]:mt-1.5 [&_p]:mb-0 [&_p]:text-[#747975] [&_p]:text-[12px]
      ">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>

      <div className="flex items-center gap-5 shrink-0">
        <span className="
          inline-flex items-center gap-1.5 text-[#747975] text-[9px] tracking-[1px] uppercase
          before:content-[''] before:size-[5px] before:rounded-full before:bg-[#91aa95]
          [@media(max-width:640px)]:hidden
        ">Frontend demo</span>

        {showCreatePost && (
          <Button
            className="min-h-[42px]! py-2.5! px-[17px]! gap-2! text-[13px]!"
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
