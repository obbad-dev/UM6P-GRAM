import campusPhoto from '../assets/campus-photo.jpg'
import './AuthHero.css'

function AuthHero() {
  return (
    <section className="left-panel">

      <span className="campus-star">✳</span>

      <p className="eyebrow">
        ONE CAMPUS. SO MANY STORIES.
      </p>

      <h1 className="hero-title">
        Your campus,<br />
        a little closer<span className="dot">.</span>
      </h1>

      <p className="hero-description">
        Big ideas. Everyday moments.<br />
        A community that feels like you.
      </p>

      <div className="photo-container">

        <img
          src={campusPhoto}
          alt="UM6P Campus"
          className="campus-photo"
        />

        <div className="campus-footer">
          <span>♡ More than a place to study.</span>
          <span>A place to belong.</span>
        </div>

        <span className="location-badge">
          📍 Rabat, Morocco
        </span>

      </div>

    </section>
  )
}

export default AuthHero