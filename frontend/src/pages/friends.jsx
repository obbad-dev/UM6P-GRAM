import { useState } from 'react'
import { Search } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import ContentLayout from '../components/ContentLayout'
import FriendCard from '../components/FriendCard'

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

      <ContentLayout>
        <section className="w-full max-w-[820px] min-w-0 text-[#252927] @container" aria-labelledby="friends-title">
          <header className="
            [&_h2]:my-2.5 [&_h2]:text-[clamp(24px,3vw,32px)] [&_h2]:tracking-[-1px] [&_p]:m-0
            [&_p]:text-[#69716c] [&_p]:text-[14px]
          ">
            <p className="text-[#806c60]! text-[10px]! font-semibold tracking-[1.4px] uppercase">Life is better connected</p>
            <h2 id="friends-title">Find your kind of people.</h2>
            <p>Classmates today. Connections for a lifetime.</p>
          </header>

          <label className="
            flex items-center gap-2.5 mt-[26px] mb-5 px-3.5 min-h-11 border border-[#dedfdd] rounded-lg
            bg-white text-[#747975] focus-within:[outline:2px_solid_#bc4627] [&_input]:w-full
            [&_input]:min-w-0 [&_input]:border-0 [&_input]:outline-none [&_input]:bg-transparent
            [&_input]:[font:inherit]
          ">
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

          <div className="flex gap-6 mb-5 border-b border-[#e5e7e6]" role="group" aria-label="People filter">
            <button
              className="
                py-3 px-0 border-0 border-b-2 border-transparent bg-transparent text-[#666d68]
                [font-family:inherit] text-[14px] cursor-pointer aria-pressed:border-b-[#d45230]
                aria-pressed:text-[#ae3f24] aria-pressed:font-semibold
              "
              type="button"
              aria-pressed={activeTab === 'friends'}
              onClick={() => changeTab('friends')}
            >
              My friends <span className="ml-1 py-0.5 px-1.5 rounded-[5px] bg-[#fff0e9] text-[#ae3f24] text-[12px]">{friendCount}</span>
            </button>

            <button
              className="
                py-3 px-0 border-0 border-b-2 border-transparent bg-transparent text-[#666d68]
                [font-family:inherit] text-[14px] cursor-pointer aria-pressed:border-b-[#d45230]
                aria-pressed:text-[#ae3f24] aria-pressed:font-semibold
              "
              type="button"
              aria-pressed={activeTab === 'discover'}
              onClick={() => changeTab('discover')}
            >
              Discover people
            </button>
          </div>

          {notice && <p className="text-[#59635c] text-[14px]" role="status">{notice}</p>}

          <div className="grid grid-cols-2 gap-4 [@container(max-width:480px)]:grid-cols-1">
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
            <p className="text-[#59635c] text-[14px]">
              {query
                ? `No students match “${search.trim()}”.`
                : activeTab === 'friends'
                  ? 'Your friends list is empty. Open Discover people to add someone.'
                  : 'You are already friends with everyone in this demo.'}
            </p>
          )}
        </section>
      </ContentLayout>
    </>
  )
}
