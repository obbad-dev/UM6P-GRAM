import { ArrowUpRight, MapPin } from 'lucide-react'
import campusPhoto from '../assets/campus-photo.jpg'
import { useContext } from 'react'
import { AuthContext } from '../context/AuthContext'
import { getInitials } from '../utils/getInitials'
import { Link } from 'react-router-dom'

function RightSidebar() {
  const { user } = useContext(AuthContext);

  return (
    <div className="
      sticky top-[30px] flex w-[340px] shrink-0 flex-col gap-6 [@media(max-width:1250px)]:hidden
      in-[.post-page]:top-6
    ">
      {/* campus usre */}
      <div className="flex items-center gap-3">

        <div className="grid place-items-center size-[38px] rounded-full bg-[#f5dfcf] text-[#88583d] text-[12px]">
          {getInitials(user.fullName)}
        </div>

        <div className="flex flex-1 flex-col gap-1 text-[12px] [&_small]:text-[#747975] [&_small]:text-[11px]">
          <strong>{user?.fullName}</strong>
          <small>{user?.school}</small>
        </div>

        <Link to="/profile">
          <ArrowUpRight size={16} />
        </Link>
      </div>

      {/* campus card*/}
      <section className="
      bg-white border border-[#e8e8e6] rounded-xl overflow-hidden [&_img]:block [&_img]:w-full
      [&_img]:h-[140px] [&_img]:object-cover
    ">
        <img src={campusPhoto} alt="UM6P campus" />

        <div className="p-3 [&_h3]:mt-0 [&_h3]:mb-2.5 [&_h3]:text-[16px]">
          <span className="text-[#ed5b35] text-[10px] font-bold tracking-[1px] uppercase">um6p</span>
          <p className="mt-2.5 mb-2 text-[8px] text-[#9b7966] tracking-[1.2px] uppercase">One campus. Endless possibilities.</p>

          <h3 className="font-semibold text-[#252927]">
            Somewhere to belong.
          </h3>

          <div className="flex items-center gap-1 text-[#747975] text-[10px]">
            <MapPin size={12} />
            Rabat, Morocco
          </div>

        </div>

      </section>

      {/* campus footer*/}
      <footer className="
      border-t border-[#e8e8e6] pt-6 px-1.5 [&_h3]:mt-0.5 [&_h3]:mb-4 [&_h3]:text-[16px]
      [&_h3]:text-[#4c4d4c] [&_h3]:font-semibold [&_p]:mt-1 [&_p]:mb-0 [&_p]:text-[11px]
      [&_p]:text-[#747975] [&_p]:leading-[1.4]
    ">

        <h3>Better, together.</h3>

        <p>A place for your ideas, your everyday, and the people who make it all worthwhile.</p>

      </footer>


    </div>
  )
}

export default RightSidebar
