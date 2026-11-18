
import './App.css'
import campusPhoto from './assets/campus-photo.jpg'

function App() {
  return (
    <main className="page">

      {/* LEFT PANEL */}
      <section className="left-panel">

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

          <span className="location-badge">
            📍 Rabat, Morocco
          </span>
        </div>

      </section>

      {/* RIGHT PANEL */}
      <section className="right-panel">
        <h1>Welcome to UM6PGram</h1>
        <p>Good to see you again.</p>
      </section>

    </main>
  )
}

export default App
