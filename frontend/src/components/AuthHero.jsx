import campusPhoto from '../assets/campus-photo.jpg'

function AuthHero() {
  return (
    <section className="
      relative min-w-0 p-[50px] bg-[#f8eee5] rounded-[18px] [@media(max-width:1100px)]:p-[35px]
      [@media(max-width:768px)]:hidden
    ">

      <span className="
        absolute top-[42px] right-[50px] text-[36px] text-[#ed5b35] font-light
        [@media(max-width:1100px)]:right-[35px]
      ">✳</span>

      <p className="text-[10px] tracking-[2px] text-[#9b7966] mb-[70px]">
        ONE CAMPUS. SO MANY STORIES.
      </p>

      <h1 className="
        text-[54px] leading-[1.05] tracking-[-2px] text-[#242830] mb-6
        [@media(max-width:1100px)]:text-[44px]
      ">
        Your campus,<br />
        a little closer<span className="text-[#f25736]">.</span>
      </h1>

      <p className="text-[15px] leading-[1.7] text-[#9b7966] mb-9">
        Big ideas. Everyday moments.<br />
        A community that feels like you.
      </p>

      <div className="relative w-full">

        <img
          src={campusPhoto}
          alt="UM6P Campus"
          className="block w-full h-[clamp(350px,50vh,500px)] object-cover rounded-[65px_8px_8px_8px]"
        />

        <div className="flex justify-between gap-2.5 mt-5 text-[11px] text-[#9b7966]">
          <span>♡ More than a place to study.</span>
          <span>A place to belong.</span>
        </div>

        <span className="
          absolute bottom-[18px] left-[18px] bg-white text-[#242830] py-2.5 px-3.5 rounded-[30px]
          text-[12px]
        ">
          📍 Rabat, Morocco
        </span>

      </div>

    </section>
  )
}

export default AuthHero
