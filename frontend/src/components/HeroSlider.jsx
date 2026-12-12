export default function HeroSlider() {
  return (
    <picture>
      <source
        type="image/jpeg"
        media="(max-width: 767px)"
        srcSet="/images/hero/hero-full-1280.jpg 1280w, /images/hero/hero-full.jpg 1672w"
        sizes="100vw"
      />
      <source
        type="image/jpeg"
        srcSet="/images/hero/hero-full-1280.jpg 1280w, /images/hero/hero-full.jpg 1672w"
        sizes="100vw"
      />
      <img
        src="/images/hero/hero-full.png"
        alt="Armada Rental Karsa"
        width="1672"
        height="941"
        className="absolute inset-0 h-full w-full object-cover object-[50%_35%]"
        loading="eager"
        fetchPriority="high"
        decoding="async"
      />
    </picture>
  )
}
