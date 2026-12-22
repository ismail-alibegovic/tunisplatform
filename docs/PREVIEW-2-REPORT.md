# Preview 2: shorter pages, simpler booking, the supplier's whole offer

Branch `claude/quirky-archimedes-jqhupy`, 22 December 2026. Bookings, payment, e-mails,
indexing and the domain stay in demo mode.

## What changed for the guest

- **Homepage.** The line with the number of excursions and "Demo rates" is gone from the hero, and so is
  "Recently viewed". The package price and button sit in one pill in the hero. Packages are chosen by town
  in one row of buttons; Djerba is one of the towns. "Days out for the mild months" is four small cards
  and one button to the catalogue.
- **Package page.** Price, what is included and the booking card fit in about two laptop screens. The
  arched photo frame is gone. The card says from how many people a departure runs.
- **Excursions and Circuits.** Filters at the side, three cards in a row on a laptop and four on a wide
  screen. On a phone the filters open in a sheet.
- **Booking.** Date, party, contact, hotel and note on one screen; the hotel can follow later. No longer
  asked: names of companions, nationality, ages of children, a separate pickup zone.
- **Plan your own.** Party and dates first, then trips; the total and the request button stay in view.
  Normal prices, no package discount.
- **Phone.** Long parts start folded, photos are smaller, and the laptop booking card no longer flashes
  on a phone while the page loads.

## Offer

- Of the 54 supplier listings in the client's copy, 47 are offered and 7 are withdrawn by the agreed rule.
  Three were missing and are added: t1058311, t1353415, t1378063. See `DJERBA-SUPPLIER-INVENTORY.md`.
- Two Circuits on request, without a price: `seven-day-southern-tunisia-trek` and
  `thirteen-day-all-tunisia-circuit`. Own texts in six languages, daily programme, map, calendar from
  1 November to 30 April. The day plan is ours and waits for the operator.
- Mentions of withdrawn rides as optional extras are removed from every programme.

## Pickup times

- Mainland: the operator's sheets for Monastir, Hammamet, Sousse, Port El Kantaoui and Mahdia were compared
  cell by cell with `data/mainland-pickup.json`; no difference.
- Djerba: columns 1 to 10 of the 2025 timetable are shown as planned times, with a note that they come from
  the 2025 timetable. Columns 11 to 14 are kept in the data and not shown. Two hotels printed one under the
  other in column 3 used to be one entry; they are now two.
- Printed columns without a product, so not shown: Uthina and Sidi Bou Saïd, Friguia Zulu, Bizerte,
  the Djerbian evening and the boat row.

## Waiting for the operator

1. Prices and day plans for the two new Circuits, and every price marked as proposed.
2. The supplement when fewer than four people book.
3. The final package discount; the current one is 5 to 10%.
4. Programmes for the seven supplier offers without programme text: t1353618, t876561, t875987, t1054655,
   t1365297, t1150159, t1054623.
5. Whether the 2025 Djerba times hold for the new season, and whether columns 11 to 14 are served.
6. Which excursions run in summer, and whether the two Meliá names in Mahdia are one hotel.
7. Rights to the supplier's photos.
