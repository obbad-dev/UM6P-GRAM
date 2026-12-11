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

              <h2 className='profile-name'>Yassine Amrani</h2>
              <p className='profile-username'>@yassine.amrani</p>
              <p className='profile-bio'>Computer science, good coffee &amp; campus sunsets.</p>
              <p className='profile-school'>School of Computer Science · UM6P</p>
              <div className='profile-stats'>
                <span><strong>2</strong> posts</span> 
                <span><strong>3</strong> friends</span> 
              </div>
            </div>
          </section>

          <h2 className='profile-moments-title'>Your moments</h2>
        </div>
      </ContentLayout>
    </>
  )
}