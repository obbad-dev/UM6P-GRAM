import RightSidebar from './RightSidebar'

function ContentLayout({ children }) {
  return (
    <div className="flex items-start max-w-[1300px] mx-auto my-4 px-4 gap-4 md:my-[30px] md:px-[30px] md:gap-8">
      <div className="flex flex-1 justify-center min-w-0">{children}</div>

      <RightSidebar />
    </div>
  )
}

export default ContentLayout
