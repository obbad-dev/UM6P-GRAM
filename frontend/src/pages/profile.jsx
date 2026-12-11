import PageHeader from '../components/PageHeader'
import ContentLayout from '../components/ContentLayout'
import { Pencil } from 'lucide-react';
import './profile.css'

export default function Profile() {
  return (
    <>
      <PageHeader
        title="Profile"
        subtitle="A little corner of campus, all yours."
      />

      <ContentLayout>
        <div className="profile-column">
          <section className="profile-card">
            <div className="profile-cover" />

            <div className="profile-details">
              <div className="profile-actions">
                <span className="profile-avatar">YA</span>
                <button type="button" className='profile-edit'>
                  <Pencil size={15} aria-hidden="true" />
                  Edit profile
                </button>
              </div>

              <h2>Yassine Amrani</h2>
              <p>@yassine.amrani</p>
              <p>Computer science, good coffee &amp; campus sunsets.</p>
              <p>School of Computer Science · UM6P</p>
              <hr />
              <p>2 posts · 3 friends</p>
            </div>
          </section>

          <h2>Your moments</h2>
        </div>
      </ContentLayout>
    </>
  )
}