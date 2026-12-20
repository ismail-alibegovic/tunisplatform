import L from "leaflet";
import { pickLocalized, tx } from "@/lib/i18n/catalog";

const TILES = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
/** Long enough for a slow phone connection, short enough not to leave people guessing. */
const GIVE_UP_MS = 8000;

const TEXT = {
  en: {
    loading: "Loading the map…",
    offline:
      "The map background is not loading right now. The stops, route and booking still work.",
  },
  pl: {
    loading: "Wczytywanie mapy…",
    offline:
      "Tło mapy chwilowo się nie wczytuje. Przystanki, trasa i rezerwacja działają dalej.",
  },
};

/**
 * The OpenStreetMap background, with a visible state while it loads and a
 * plain message if it never arrives. Markers and routes are drawn by the
 * page itself, so they stay usable either way.
 */
export function addBaseTiles(map: L.Map, attribution: string): L.TileLayer {
  const locale = document.documentElement.lang.slice(0, 2) || "en";
  const text = pickLocalized(TEXT, locale);
  localizeZoomControl(map, locale);
  const status = L.DomUtil.create("p", "map-tile-status", map.getContainer());
  status.setAttribute("role", "status");
  status.setAttribute("data-testid", "map-tile-status");

  let loaded = 0;
  let failed = 0;
  const show = (state: "loading" | "ready" | "offline") => {
    status.dataset.state = state;
    status.textContent = state === "ready" ? "" : text[state];
  };
  show("loading");

  const layer = L.tileLayer(TILES, { attribution, maxZoom: 18 });
  layer.on("tileload", () => {
    loaded += 1;
    show("ready");
  });
  layer.on("tileerror", () => {
    failed += 1;
    if (loaded === 0 && failed >= 3) show("offline");
  });
  const timer = window.setTimeout(() => {
    if (loaded === 0) show("offline");
  }, GIVE_UP_MS);
  map.on("unload", () => {
    window.clearTimeout(timer);
    status.remove();
  });
  return layer.addTo(map);
}

/** Leaflet's zoom buttons carry English titles; give them the page language. */
function localizeZoomControl(map: L.Map, locale: string) {
  const control = map.getContainer().querySelector(".leaflet-control-zoom");
  if (!control) return;
  const titles: [string, string][] = [
    [".leaflet-control-zoom-in", tx(locale, "Zoom in", "Powiększ")],
    [".leaflet-control-zoom-out", tx(locale, "Zoom out", "Pomniejsz")],
  ];
  for (const [selector, title] of titles) {
    const button = control.querySelector(selector);
    button?.setAttribute("title", title);
    button?.setAttribute("aria-label", title);
  }
}
