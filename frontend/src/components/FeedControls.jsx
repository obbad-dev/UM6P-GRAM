export default function FeedControls({ sort, onSortChange }) {
  return (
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
  )
}