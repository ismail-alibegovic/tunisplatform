# Customer experience enhancement: delivery

Branch `feature/customer-experience`, from `da5d86d`. The audit, decisions and priorities are in [CUSTOMER-EXPERIENCE-PLAN.md](CUSTOMER-EXPERIENCE-PLAN.md). Open questions for the operator are in [CLIENT-CONFIRMATIONS.md](CLIENT-CONFIRMATIONS.md). Screenshots are in [screenshots/customer-experience](screenshots/customer-experience), named `page-size-before` and `page-size-after`. They show the top of long pages.

## Functionality

| Area | Before | Now | Tests |
| --- | --- | --- | --- |
| Phone navigation | Header and drawer | Home, Explore, Map, Saved and My Trip in a fixed bar that sits under the booking bar | browser |
| Home | Long stacks on phones | Eight theme shortcuts, recently viewed, hotel area and return time. 18,731 px down to 14,986 px at 390 px | browser |
| Back at your hotel by | Missing | Before lunch (13:00), 14:00, 17:00 or 19:00, on home, catalogue and map. Multi-day trips never match | unit, browser |
| Hotel area | Destination pages only | Chosen once, kept on the device, used in planner and enquiry | browser |
| Comparison | Standard and VIP of one excursion | Up to three excursions, for one departure town, in both languages | unit, browser |
| Recommendations | Same category and town | Each names a reason from the data: runs on your date, stops at the same place, similar length or similar price. No popularity claims | unit, browser |
| Local memory | Saved excursions and collections | Also recently viewed, comparison, hotel and saved plans, shared by EN and PL | unit, browser |
| Excursion page | Good | Links to places, show on map, compare, help links with context, child price for both options | browser |
| Map | Section on home | Own page with place cards, return-time filter and shareable links | browser |
| Planner | Lost on reload | Draft kept, free days, notes, distance warning, map, saved plans, share link, PDF | unit, browser |
| Sharing | Missing | Link and PDF say that times and prices are illustrative. The link never carries the hotel | unit, browser |
| Tunisia guide | Missing | 49 places with sources and the excursions that stop there | browser |
| Assistance | Five generic topics | VIP, personal package, group and longer journey added. The form knows the excursion | browser |
| WhatsApp | Not configured | Still hidden. It appears when `NEXT_PUBLIC_CONTACT_WHATSAPP` holds a confirmed number | not tested with a number |
| Booking, payment simulation, vouchers, pricing, seasons, VIP | Working | Unchanged | existing suite |

Still in place: 46 excursions in the data, 40 of them public, six departure towns and nine Summer Experiences.

Two lines of copy were corrected because nothing supported them: a promise of a private vehicle and dedicated guide in the planner's VIP text, and "real operating schedules" in the planner introduction.

## Checks

| Check | Result |
| --- | --- |
| TypeScript, ESLint, production build | pass |
| Unit tests | 110 of 110 (81 existing, 29 new) |
| Browser tests | 81 of 81 (59 existing, 22 new), in the last two full runs |
| Overflow | none at 320, 360, 375, 390, 430, 768, 1024, 1280 and 1440 px, in EN and PL |

No existing test was changed. `i18n-vip.spec.ts` 07-09, which failed 4 of 6 repeats on the baseline, now passes.

One existing test can still fail now and then: `platform.spec.ts` 29-30, "All images load". It failed in one earlier full run and in 1 of 15 repeats. When the OpenStreetMap tile server stalls, Chrome holds back other images from the local HTTP/1.1 server. With tiles blocked on purpose, 10 photos stayed pending on the local home page and none on the production site.

## Performance

Lab run at 390 px with a throttled network and CPU, on a local production build. Lower is better.

| Page | LCP ms | CLS | Images KB | JavaScript KB | Total KB | Requests |
| --- | --- | --- | --- | --- | --- | --- |
| Home EN | 6084 → 1692 | 0 → 0 | 1330 → 312 | 299 → 296 | 1933 → 953 | 43 → 61 |
| Home PL | 6084 → 1676 | 0 → 0 | 1330 → 312 | 299 → 296 | 1951 → 973 | 43 → 61 |
| Catalogue | 5148 → 2028 | 0 → 0 | 759 → 129 | 336 → 357 | 1362 → 877 | 36 → 46 |
| Excursion | 4116 → 1896 | 0 → 0 | 355 → 112 | 340 → 360 | 935 → 836 | 37 → 49 |
| Planner | 1284 → 1332 | 0.111 → 0 | 393 → 74 | 299 → 335 | 943 → 795 | 32 → 40 |
| VIP | 3360 → 1924 | 0 → 0 | 135 → 43 | 298 → 319 | 665 → 719 | 31 → 41 |

Most of the gain comes from photo sizes prepared during the build by `scripts/build-image-sizes.mjs`. The costs: more requests on every page, up to 36 KB more JavaScript, a planner LCP 48 ms slower and a VIP page 54 KB heavier.

## Limitations

- The mobile reference screenshot named in the brief was not attached. The phone layout follows the written description.
- Prices, times, seasons and pickup areas are illustrative. Nothing here confirms them.
- Six circuits of 3 to 7 days stay off the public site, because existing tests require it. Visitors can ask for a longer journey instead.
- Everything remembered lives in one browser. There are no accounts, and clearing the browser data removes it.
- The contact form is still a simulation. It sends nothing.
- Map tiles come from the public OpenStreetMap server, which is meant for light use. Choose a tile provider before launch.
