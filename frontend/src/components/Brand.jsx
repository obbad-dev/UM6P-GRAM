export default function Brand() {
  return (
    <div className="flex items-center gap-[11px] text-[25px] font-bold tracking-[-1px]">
      <div className="
        grid grid-cols-[12px_12px] grid-rows-[12px_12px] gap-[3px] -rotate-5 [&>span]:bg-[#ed5b35]
        [&>span]:rounded-[2px] [&>span:last-child]:rounded-br-lg
      " aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>

      <span>
        um6pgram<span className="text-[#f25736]">.</span>
      </span>
    </div>
  )
}
