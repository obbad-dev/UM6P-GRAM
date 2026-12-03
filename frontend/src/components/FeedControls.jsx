import { Search } from 'lucide-react'

export default function FeedControls({
  search, onSearchChange,
  category, onCategoryChange,
  sort, onSortChange,
}) {
  return (
    <>
      <div className="feed-heading">
        <h2>Around UM6P</h2>

        <select
          aria-label="Sort posts"
          value={sort}
          onChange={(event) => onSortChange(event.target.value)}
        >
          <option value="latest">Latest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      <div className="feed-filters">
        <label className="feed-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search posts"
            placeholder="Search people, moments, or ideas..."
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </label>

        <select
          aria-label="Post category"
          value={category}
          onChange={(event) => onCategoryChange(event.target.value)}
        >
          <option value="">All posts</option>
          <option value="Campus life">Campus life</option>
          <option value="Study">Study</option>
        </select>
      </div>
    </>
  )
}