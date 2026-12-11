export default function HeroSlider() {
  return (
    <img
      src="/images/hero/hero-full.png"
      alt="Armada Rental Karsa"
      className="absolute inset-0 w-full h-full object-cover object-[50%_35%]"
      loading="eager"
      fetchPriority="high"
      decoding="async"
    />
  )
}

