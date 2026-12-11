import { useState } from 'react'
import { Search } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import ContentLayout from '../components/ContentLayout'
import FriendCard from '../components/FriendCard'
import './friends.css'

const initialPeople = [
  {
    id: 1,
    name: 'Aya Benali',
    username: 'aya.benali',
    initials: 'AB',
    school: 'School of Architecture',
    color: 'green',
    isFriend: true,
  },
  {
    id: 2,
    name: 'Omar El Fassi',
    username: 'omar.elfassi',
    initials: 'OE',
    school: 'School of Computer Science',
    color: 'purple',
    isFriend: true,
  },
  {
    id: 3,
    name: 'Salma Idrissi',
    username: 'salma.idrissi',
    initials: 'SI',
    school: 'School of Business',
    color: 'pink',
    isFriend: true,
  },
  {
    id: 4,
    name: 'Amine Tazi',
    username: 'amine.tazi',
    initials: 'AT',
    school: 'School of Engineering',
    color: 'blue',
    isFriend: false,
  },
  {
    id: 5,
    name: 'Lina Alaoui',
    username: 'lina.alaoui',
    initials: 'LA',
    school: 'School of Computer Science',
    color: 'peach',
    isFriend: false,
  },
]

export default function Friends() {
  const [people, setPeople] = useState(initialPeople)
  const [activeTab, setActiveTab] = useState('friends')
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState('')

  function updateFriendship(person, isFriend) {
    setPeople((currentPeople) =>
      currentPeople.map((student) =>
        student.id === person.id ? { ...student, isFriend } : student
      )
    )

    setNotice(
      isFriend
        ? `${person.name} was added to My friends.`
        : `${person.name} was removed from My friends.`
    )
  }

  function changeTab(tab) {
    setActiveTab(tab)
    setNotice('')
  }

  const friendCount = people.filter((person) => person.isFriend).length
  const query = search.trim().toLowerCase()

  const visiblePeople = people.filter((person) => {
    const matchesTab = person.isFriend === (activeTab === 'friends')
    const searchText = `${person.name} @${person.username} ${person.school}`

    return matchesTab && searchText.toLowerCase().includes(query)
  })

  return (
    <>
      <PageHeader
        title="Your people"
        subtitle="Good connections start right here."
      />

      <div className="friends-page">
        <ContentLayout>
          <section className="friends-column" aria-labelledby="friends-title">
            <header className="friends-intro">
              <p className="friends-eyebrow">Life is better connected</p>
              <h2 id="friends-title">Find your kind of people.</h2>
              <p>Classmates today. Connections for a lifetime.</p>
            </header>

            <label className="friends-search">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                aria-label="Search students or schools"
                placeholder="Search students or schools..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setNotice('')
                }}
              />
            </label>

            <div className="friends-tabs" role="group" aria-label="People filter">
              <button
                type="button"
                aria-pressed={activeTab === 'friends'}
                onClick={() => changeTab('friends')}
              >
                My friends <span className="friends-count">{friendCount}</span>
              </button>

              <button
                type="button"
                aria-pressed={activeTab === 'discover'}
                onClick={() => changeTab('discover')}
              >
                Discover people
              </button>
            </div>

            {notice && <p className="friends-notice" role="status">{notice}</p>}

            <div className="friends-grid">
              {visiblePeople.map((person) => (
                <FriendCard
                  key={person.id}
                  person={person}
                  onAdd={(student) => updateFriendship(student, true)}
                  onRemove={(student) => updateFriendship(student, false)}
                />
              ))}
            </div>

            {visiblePeople.length === 0 && (
              <p className="friends-empty">
                {query
                  ? `No students match “${search.trim()}”.`
                  : activeTab === 'friends'
                    ? 'Your friends list is empty. Open Discover people to add someone.'
                    : 'You are already friends with everyone in this demo.'}
              </p>
            )}
          </section>
        </ContentLayout>
      </div>
    </>
  )
}