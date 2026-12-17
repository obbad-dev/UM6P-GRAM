import { ArrowUpRight, MapPin } from 'lucide-react'
import campusPhoto from '../assets/campus-photo.jpg'
import './RightSidebar.css'
import { useContext } from 'react'
import { AuthContext } from '../context/AuthContext'
import { getInitials } from '../utils/getInitials'
import { Link } from 'react-router-dom'

function RightSidebar() {
  const { user } = useContext(AuthContext);

  return (
    <div className="right-sidebar">
      {/* campus usre */}
      <div className="right-sidebar-user">

        <div className="right-sidebar-avatar">
          {getInitials(user.fullName)}
        </div>

        <div className="right-sidebar-user-info">
          <strong>{user.fullName}</strong>
          <small>{user.school}</small>
        </div>

        <Link to="/profile">
          <ArrowUpRight size={16} />
        </Link>
      </div>

      {/* campus card*/}
      <section className="right-sidebar-card">
        <img src={campusPhoto} alt="UM6P campus" />

        <div className="right-sidebar-card-info">
          <span className="right-sidebar-label">um6p</span>
          <p className="right-sidebar-eyebrow">One campus. Endless possibilities.</p>

          <h3>Somewhere to belong.</h3>

          <div className="right-sidebar-location">
            <MapPin size={12} />
            Rabat, Morocco
          </div>

        </div>

      </section>

      {/* campus footer*/}
      <footer className="right-sidebar-footer">

        <h3>Better, together.</h3>

        <p>A place for your ideas, your everyday, and the people who make it all worthwhile.</p>

      </footer>


    </div>
  )
}

export default RightSidebar