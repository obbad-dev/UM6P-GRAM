import RightSidebar from './RightSidebar'

function ContentLayout({ children }) {
  return (
    <div className="flex items-start max-w-[1300px] my-[30px] mx-auto px-[30px] gap-8 box-border">
      <div className="flex flex-1 justify-center min-w-0">{children}</div>

      <RightSidebar />
    </div>
  )
}

export default ContentLayout
