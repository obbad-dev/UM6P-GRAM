const colors = {
  peach: 'bg-peach-bg text-peach-ink',
  green: 'bg-green-bg text-green-ink',
  purple: 'bg-purple-bg text-purple-ink',
}

export function chatAvatar(color, compact = false) {
  const size = compact ? 'size-9 text-[12px]' : 'size-11 text-[14px]'
  return `grid shrink-0 place-items-center rounded-full font-semibold ${size} ${colors[color] ?? ''}`
}
