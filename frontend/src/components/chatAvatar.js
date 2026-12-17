const colors = {
  peach: 'bg-[#f5e1d4] text-[#945b3e]',
  green: 'bg-[#e1ebe4] text-[#365445]',
  purple: 'bg-[#eae6f5] text-[#66539c]',
}

export function chatAvatar(color, compact = false) {
  const size = compact ? 'size-9 text-[12px]' : 'size-11 text-[14px]'
  return `grid shrink-0 place-items-center rounded-full font-semibold ${size} ${colors[color] ?? ''}`
}
