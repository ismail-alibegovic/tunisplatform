import type { ActiveLocale } from "@/config/locales";
import { getMediaManifest } from "@/lib/data";
import { getLocalizedMediaMap } from "@/lib/localizeData";

export interface Photo {
  src: string;
  alt: string;
}

/** Looks up photos by manifest id, with alt text in the reader's language. */
export async function getPhotoLookup(
  locale: ActiveLocale,
): Promise<(id: string) => Photo> {
  const [manifest, text] = await Promise.all([
    getMediaManifest(),
    getLocalizedMediaMap(locale),
  ]);
  return (id) => {
    const asset = manifest.find((m) => m.id === id);
    if (!asset) throw new Error(`Unknown photo "${id}"`);
    return { src: asset.path, alt: text[id]?.alt ?? asset.alt };
  };
}
