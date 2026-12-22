import Image from "next/image";

export interface PlaceOnStrip {
  id: string;
  name: string;
  description: string;
  image: { src: string; alt: string };
}

/** Places in tall arches, side by side. */
export function PlaceStrip({ places }: { places: PlaceOnStrip[] }) {
  return (
    <ul className="mt-9 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-4">
      {places.map((place) => (
        <li key={place.id}>
          <div className="overflow-hidden rounded-[1.5rem] relative aspect-[5/7] bg-petrol">
            <Image
              src={place.image.src}
              alt={place.image.alt}
              fill
              sizes="(max-width: 1023px) 50vw, 25vw"
              className="object-cover"
            />
          </div>
          <h3 className="mt-4 text-lg leading-tight sm:text-xl">
            {place.name}
          </h3>
          <p className="mt-1.5 text-[15px] leading-relaxed">
            {place.description}
          </p>
        </li>
      ))}
    </ul>
  );
}
