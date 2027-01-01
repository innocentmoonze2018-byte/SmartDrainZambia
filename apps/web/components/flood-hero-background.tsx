import Image from "next/image";

/**
 * Decorative, full-hero photography. The two supplied Lusaka flood photographs
 * crossfade on a slow loop; the overlay keeps the existing hero copy readable.
 */
export function FloodHeroBackground() {
  return (
    <div className="flood-hero-background" aria-hidden="true">
      <div className="flood-hero-background__slide flood-hero-background__slide--one">
        <Image
          src="/images/lusaka-flooded-road-after-rain-2024.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="flood-hero-background__image"
        />
      </div>
      <div className="flood-hero-background__slide flood-hero-background__slide--two">
        <Image
          src="/images/lusaka-flooded-street-january-2024.jpg"
          alt=""
          fill
          loading="eager"
          sizes="100vw"
          className="flood-hero-background__image"
        />
      </div>
      <div className="flood-hero-background__overlay" />
    </div>
  );
}
