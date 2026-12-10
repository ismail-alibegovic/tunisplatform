# Visual Identity & Design Direction

**Platform Working Brand:** Tunaya *(temporary working brand; typographically tested for Tuniway and Zayra)* `[requires-client-confirmation]`  
**Selected Direction:** **Editorial Mediterranean Craft**

---

## 1. Visual Identity Exploration & Selection

To avoid generic OTA marketplace aesthetics (GetYourGuide/SeePlaces) and cliché Tunisian resort templates (turquoise gradients, palm silhouettes, and emoji lists), we evaluated two distinct creative directions:

### Direction A (Explored & Rejected): *Coastal Azure Utility*
- **Concept:** Crisp white (`#FFFFFF`) background, bright Aegean cyan (`#0E7490`) primary buttons, geometric sans-serif headings, card-grid density similar to European ferry/activity aggregators (inspired lightly by Fjord Tours' functional layer).
- **Strengths:** High scannability for quick half-day boat/quad filtering.
- **Why Rejected:** Visually indistinguishable from generic SaaS booking widgets or GetYourGuide white-labels; loses the warm limestone, terracotta pottery, Roman stone, and Sahelian architectural gravity that distinguish Tunisia from generic Mediterranean beach destinations.

### Direction B (Selected): *Editorial Mediterranean Craft*
- **Concept:** Inspired by the narrative restraint of **Black Tomato**, the grounded outdoor clarity of **Much Better Adventures**, the heritage authority of **Abercrombie & Kent**, and the modular timeline clarity of **Fjord Tours**—reinterpreted through Tunisian materiality: Monastir Ribat limestone, Nabeul terracotta, Sidi Bou Said indigo doors, and Sahel olive groves.
- **Why Selected:** Elevates Tunisian day trips and 2-day Sahara journeys from commodity coach tickets into curated cultural and coastal experiences, justifying direct booking trust and private-tier pricing while staying brisk and effortless to book.

### Comparative Scorecard

| Criterion | Direction A: Coastal Azure Utility | Direction B: Editorial Mediterranean Craft |
|---|---|---|
| Cultural Authenticity (Monastir / Sahel / Heritage) | Moderate (generic coastal blue) | **High** (limestone, terracotta, deep sea, olive) |
| Trust for Private Charters & €185–€690 Bookings | Moderate | **High** (magazine restraint signals reliability) |
| Contrast & Readability in Bright Sunlight (Mobile) | High | **High** (Warm Ivory + Deep Charcoal `#242723` > 12:1 contrast) |
| Differentiation vs. SeePlaces / Viator / Départ | Low | **Exceptional** |

---

## 2. Color System & Semantic Tokens

All UI surfaces and interactive states must strictly adhere to this palette:

| Token | Hex | Role & Usage Rules |
|---|---|---|
| `--bg-ivory` | `#F7F3EB` | **Primary Canvas:** Warm limestone-paper page background. Never use sterile `#FFFFFF` as the global page canvas. |
| `--bg-linen` | `#EFE9DC` | **Soft Surface:** Secondary bands, excursion cards, sticky booking panel, FAQ accordions, footer background. |
| `--border-sand` | `#DCC9AA` | **Warm Structural Rule:** 1px hairlines, timeline vertical rails, subtle hover fills, tag outlines, input borders. |
| `--accent-terracotta` | `#B85F41` | **Primary Warm Accent:** Primary `Book` / `Check Availability` CTA buttons, active category indicators, highlight callouts. *(Hover: darken ~10% to `#9F4F34`)* |
| `--accent-mediterranean` | `#174B63` | **Secondary Coastal Accent:** Maritime/Kuriat badges, departure hub pills, secondary outline/solid buttons, trust guarantees, link hovers. |
| `--accent-olive` | `#65704D` | **Natural & Verified Accent:** Included-item checkmarks, UNESCO / ecological reserve tags (Kuriat turtles, Zaghouan), `[source-verified]` calm status indicators. |
| `--text-charcoal` | `#242723` | **Primary Ink & Deep Anchor:** Body text, editorial headings, dark contrast footer or Sahara evening editorial section. Muted secondary ink: `rgba(36, 39, 35, 0.72)`. |

**Contrast Rules:**
- Body copy (`#242723`) on `#F7F3EB` or `#EFE9DC` achieves > 11:1 AAA contrast.
- White/Ivory text (`#F7F3EB`) on `#B85F41` Terracotta requires bold `>=16px` or `14px` semibold; for small `12px` labels, prefer `#174B63` or `#242723` backgrounds for maximum legibility.

---

## 3. Typography System

A disciplined three-voice typographic hierarchy inspired by modern travel journals and architectural monographs:

1. **Display & Editorial Headings (Serif):** `Fraunces` or `Cormorant Garamond` *(recommended: `Fraunces` with optical sizing for sturdy mobile rendering and warm curves, or `Cormorant Garamond` `500/600` for high-contrast editorial elegance)*
   - Used for Hero `h1`, Section `h2`, Destination Dossier titles, and pull quotes.
   - Tight tracking (`-0.02em`), crisp line-height (`1.08–1.18`), generous top breathing room.
2. **UI, Body & Navigation (Humanist Sans):** `Plus Jakarta Sans` or `DM Sans`
   - Used for body prose (`16px–17px`, line-height `1.65`), navigation links, form inputs, pricing tables, and itinerary descriptions.
   - Clean, friendly, zero geometric stiffness; supports extended Latin diacritics cleanly (`é, è, ï, ł, ć, š, č, ž`) for future `pl`, `bs`, `fr`, `de`, and `it` locales.
3. **Operational Telemetry (Monospace):** `JetBrains Mono`
   - Used *sparingly and purposefully* for:
     - GPS coordinates (`35.7763° N, 10.8331° E`)
     - Booking references (`TUN-2026-4819`)
     - Pickup windows (`08:15 – 08:30 CET`)
     - Duration / capacity tags (`6H 30M · MAX 7`)

---

## 4. Logo System: Ribat-Arch & Compass Meridian

### 4.1 Concept & Geometry
The Tunaya identity mark draws directly from Tunisian coastal defense and maritime navigation—specifically the **stepped stone arches of the Monastir Ribat** intersected by a **fine compass meridian**:

- **Outer Frame:** A single architectural pointed/semicircular Ribat arch (`stroke-width: 1.75px`, rounded caps, never filled blobs).
- **Inner Meridian:** A fine vertical axis bisecting the arch with a small horizontal horizon/latitude tick at the springline of the arch—forming a subtle compass needle pointing south toward the Sahara and east toward the Mediterranean.
- **Wordmark:** Set in the Editorial Serif (`TUNAYA` / `Tunaya` in title case with `+0.04em` tracking), structured via a single `BRAND_CONFIG` constant so switching between **Tunaya**, **Tuniway**, or **Zayra** updates the wordmark, metadata, and voucher headers uniformly.

### 4.2 Strict Iconography Prohibitions
- **ZERO palm trees**
- **ZERO airplanes or suitcases**
- **ZERO camel silhouettes or cliché desert sun-circles**
- **ZERO gradient swooshes or multi-color 3D badges**

---

## 5. Strict Anti-AI-Slop Rules

Every screen, component, and asset must pass these design guardrails:

1. **Zero Emoji Decoration in UI:** Never copy competitor emoji bullets (`🏝️`, `🚐`, `🏛️`, `🔥`, `⭐`) into titles, buttons, or itinerary steps. Use crisp `1.5px` stroke icons (Lucide) paired with clean typography.
2. **Zero SaaS Glow / Gradient Blobs:** No purple/blue radial blurs, no glassmorphic floating pills over noisy backgrounds, no neon shadow halos.
3. **Honest Surface Elevation:** Separate layers via background tone shifts (`#F7F3EB` vs. `#EFE9DC`) and `1px solid #DCC9AA` borders—not heavy `box-shadow` drop blurs.
4. **No Fake Urgency Banners:** Never show fabricated *"Only 2 seats left!"* countdown timers or blinking red promo badges.
5. **100% Clean English Copy:** Never leave untranslated French (*"Nos services et Assistance"*) or Polish (*"od 189 zł"*) artifacts on English routes, and never display raw decimal FX artifacts like `€62.69`.
6. **Card Restraint:** Maximum 4 data groups per excursion card (Image + Category pill, Title + 1-line hook, Hub & Duration meta, Price + Format unit).

---

## 6. Component & Layout Guidelines

### 6.1 Grid & Spatial Rhythm
- **Container:** Max width `1280px` (`max-w-7xl`), generous horizontal padding (`24px` mobile, `48px` desktop).
- **Editorial Asymmetric Split:** Hero and Destination spotlights pair `7/12` photography with `5/12` typographic narrative and structured metadata.
- **Section Cadence:** Alternate `#F7F3EB` (Ivory) and `#EFE9DC` (Linen) bands with `80px–112px` vertical rhythm so long pages breathe like a print monograph.

### 6.2 Core Component Patterns
1. **Hub & Availability Search Bar:** Single unified horizontal linen bar bordered by `#DCC9AA`, containing `Departure Hub` (6 hubs only), `Date`, and `Format / Guests`, anchored by a solid `#B85F41` Terracotta `Explore Excursions` button.
2. **Excursion Card:**
   - `4:3` or `16:10` crisp `.webp` photo with `2px–6px` refined border radius (never overly bubbly `24px+` corners).
   - Top-left restrained Ivory/Charcoal pill (`Cultural & Historical`, `<= 2 Days Sahara`, etc.).
   - Bottom-aligned hairline separating hub/duration (`Monastir · Mahdia · 6h 30m`) from explicit price (`From €69 / person` or `€590 / private boat`).
3. **Checkpoint Route Timeline (Fjord Tours Pattern):**
   - Vertical `#DCC9AA` spine connecting numbered circular nodes (`01`, `02`, `03`).
   - Each node displays monospace time (`09:30`), bold title, stop duration (`1h`), concise description, and subtle GPS tag.
4. **Sticky Booking Configurator:**
   - `#EFE9DC` panel with `1px solid #DCC9AA`, segmented `Shared Group` / `Private` toggle, live city-tier price recalculation, child/adult steppers, optional extras checklist, and transparent breakdown before clicking `Continue to Checkout`.

---

## 7. Photography & Visual Asset Guidelines

- **Real Landmark Integrity (Mandatory):** Recognizable heritage sites (Monastir Ribat, Bourguiba Mausoleum, El Jem Amphitheatre, Kairouan Great Mosque, Carthage Antonine Baths, Sidi Bou Said, Dougga, Matmata, Chott El Jerid, Chebika, Kuriat Islands, Friguia Park) MUST use verified, properly licensed real photographs (e.g., Wikimedia Commons CC-BY / CC-BY-SA / Public Domain)—never AI-generated imitations.
- **Editorial Lifestyle Photography:** Non-landmark atmospheric scenes (catamaran deck on turquoise water, desert camp stargazing, Sahel olive-grove quad trail, coastal horseback ride, Tunisian mint tea table) should maintain natural warm daylight, filmic contrast, and zero oversaturated HDR skies.
- **Aspect Ratios & Framing:**
  - Hero banners: `16:9` or `16:10` wide landscape (`>= 1200px` wide), subtle bottom warm-charcoal gradient scrim (`rgba(36, 39, 35, 0.45)`) only where text overlaps.
  - Excursion cards: `4:3` landscape (`>= 800px` wide).
  - Detail gallery: 1 primary `16:10` + 3–5 supporting `4:3` thumbnails showing distinct checkpoints (e.g., for Sahara 2-Day: El Jem + Matmata + Sabria dunes + Chott El Jerid + Chebika + Kairouan).
- **Performance Standard:** All images served locally as optimized `.webp` under `public/images/` (`< 250 KB` per asset) with descriptive English `alt` text and full attribution in `docs/ASSET-SOURCES.md`.
