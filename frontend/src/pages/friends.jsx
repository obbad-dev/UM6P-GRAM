import { Search } from 'lucide-react'
import { useState, useEffect, useContext } from 'react'
import PageHeader from '../components/PageHeader'
import { getFriends, searchUsers, addFriend, removeFriend } from '../api/friends'
import ContentLayout from '../components/ContentLayout'
import FriendCard from '../components/FriendCard'
import { AuthContext } from '../context/AuthContext'

export default function Friends() {
  const [people, setPeople] = useState([])
  const [discoveredPeople, setDiscoveredPeople] = useState([])
  const [activeTab, setActiveTab] = useState('friends')
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState('')

  const { user, setUser } = useContext(AuthContext)

  useEffect(() => {
    async function loadFriends() {
      try {
        const data = await getFriends()

        const friends = data.map(person => ({
          ...person,
          isFriend: true
        }))

        setPeople(friends)
      } catch (error) {
        console.error(error)
      }
    }

    loadFriends()
  }, [])

  async function handleAddFriend(person) {
    try {
      await addFriend(person.id)

      setPeople(current => [
        ...current,
        { ...person, isFriend: true }
      ])

      setDiscoveredPeople(current =>
        current.filter(user => user.id !== person.id)
      )

      setUser((current) => ({
        ...current,
        friendsCount: current.friendsCount + 1
      }))

      setNotice('Now following')
    } catch (error) {
      setNotice(error.message)
    }
  }

  async function handleRemoveFriend(person) {
    try {
      await removeFriend(person.id)

      setPeople(current =>
        current.filter(user => user.id !== person.id)
      )

      setUser(current => ({
        ...current,
        friendsCount: current.friendsCount - 1
      }))

      setNotice('Unfollowed successfully')
    } catch (error) {
      setNotice(error.message)
    }
  }

  function changeTab(tab) {
    if (tab === activeTab)
      return

    setDiscoveredPeople([])
    setSearch('')
    setActiveTab(tab)
    setNotice('')
  }

  const friendCount = user.friendsCount
  const query = search.trim().toLowerCase()

  useEffect(() => {
    if (activeTab !== 'discover')
      return

    let cancelled = false

    async function loadUsers() {
      try {
        const data = await searchUsers(query)

        const users = data.map(person => ({
          ...person,
          isFriend: false
        }))

        if (!cancelled)
          setDiscoveredPeople(users)
      } catch (error) {
        console.error(error)
      }
    }

    loadUsers()

    return () => {
      cancelled = true
    }
  }, [activeTab, query])

  const visiblePeople = activeTab === 'discover'
    ? discoveredPeople
    : people.filter(person =>
      person.username.toLowerCase().includes(query)
    )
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
              aria-label="Search by username..."
              placeholder="Search by username..."
              value={search}
              maxLength={20}
              onChange={(event) => {
                setSearch(event.target.value)
                setDiscoveredPeople([])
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
              Following <span className="ml-1 py-0.5 px-1.5 rounded-[5px] bg-[#fff0e9] text-[#ae3f24] text-[12px]">{friendCount}</span>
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
                onAdd={handleAddFriend}
                onRemove={handleRemoveFriend}
              />
            ))}
          </div>

          {visiblePeople.length === 0 && (
            <p className="text-[#59635c] text-[14px]">
              {query
                ? `No students match “${search.trim()}”.`
                : activeTab === 'friends'
                  ? 'You are not following anyone yet. Open Discover people to follow someone.'
                  : 'Search for students by username.'}
            </p>
          )}
        </section>
      </ContentLayout>
    </>
  )
}
