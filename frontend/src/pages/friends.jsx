import { Search } from 'lucide-react'
import { useState, useEffect, useContext } from 'react'
import PageHeader from '../components/PageHeader'
import { getFriends, searchUsers, addFriend, removeFriend } from '../api/friends'
import ContentLayout from '../components/ContentLayout'
import FriendCard from '../components/FriendCard'
import Button from '../components/Button'
import { AuthContext } from '../context/AuthContext'

export default function Friends() {
  const [people, setPeople] = useState([])
  const [discoveredPeople, setDiscoveredPeople] = useState([])
  const [activeTab, setActiveTab] = useState('friends')
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState('')
  const [page, setPage] = useState({ afterId: null })
  const [nextCursor, setNextCursor] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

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

  function resetDiscovery() {
    setDiscoveredPeople([])
    setNextCursor(null)
    setPage({ afterId: null })
    setIsLoading(false)
  }

  function changeTab(tab) {
    if (tab === activeTab)
      return

    resetDiscovery()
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
      setIsLoading(true)
      setNotice('')

      try {
        const { items, nextCursor } = await searchUsers(query, page.afterId)

        if (cancelled)
          return

        const users = items.map(person => ({
          ...person,
          isFriend: false
        }))

        setDiscoveredPeople(current =>
          page.afterId === null ? users : [...current, ...users]
        )

        setNextCursor(nextCursor)
      } catch (error) {
        if (!cancelled)
          setNotice(error.message)
      } finally {
        if (!cancelled)
          setIsLoading(false)
      }
    }

    loadUsers()

    return () => {
      cancelled = true
    }
  }, [activeTab, query, page])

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
        <section className="w-full max-w-[820px] min-w-0 text-heading @container" aria-labelledby="friends-title">
          <header className="
            [&_h2]:my-2.5 [&_h2]:text-[clamp(24px,3vw,32px)] [&_h2]:tracking-[-1px] [&_p]:m-0
            [&_p]:text-caption [&_p]:text-[14px]
          ">
            <p className="text-friends-label! text-[10px]! font-semibold tracking-[1.4px] uppercase">Life is better connected</p>
            <h2 id="friends-title">Find your kind of people.</h2>
            <p>Classmates today. Connections for a lifetime.</p>
          </header>

          <label className="
            flex items-center gap-2.5 mt-[26px] mb-5 px-3.5 min-h-11 border border-control-line rounded-lg
            bg-white text-muted focus-within:[outline:2px_solid_var(--color-accent)] [&_input]:w-full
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
                resetDiscovery()
                setNotice('')
              }}
            />
          </label>

          <div className="flex gap-6 mb-5 border-b border-border" role="group" aria-label="People filter">
            <button
              className="
                py-3 px-0 border-0 border-b-2 border-transparent bg-transparent text-tab
                [font-family:inherit] text-[14px] cursor-pointer aria-pressed:border-b-tab-line
                aria-pressed:text-tab-active aria-pressed:font-semibold
              "
              type="button"
              aria-pressed={activeTab === 'friends'}
              onClick={() => changeTab('friends')}
            >
              Following <span className="ml-1 py-0.5 px-1.5 rounded-[5px] bg-surface text-tab-active text-[12px]">{friendCount}</span>
            </button>

            <button
              className="
                py-3 px-0 border-0 border-b-2 border-transparent bg-transparent text-tab
                [font-family:inherit] text-[14px] cursor-pointer aria-pressed:border-b-tab-line
                aria-pressed:text-tab-active aria-pressed:font-semibold
              "
              type="button"
              aria-pressed={activeTab === 'discover'}
              onClick={() => changeTab('discover')}
            >
              Discover people
            </button>
          </div>

          {notice && <p className="text-notice text-[14px]" role="status">{notice}</p>}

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

          {activeTab === 'discover' && nextCursor !== null && (
            <div className="flex justify-center mt-6">
              <Button
                variant="secondary"
                disabled={isLoading}
                onClick={() => setPage({ afterId: nextCursor })}
              >
                {isLoading ? 'Loading...' : 'Load more'}
              </Button>
            </div>
          )}

          {!isLoading && visiblePeople.length === 0 && (
            <p className="text-notice text-[14px]">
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
