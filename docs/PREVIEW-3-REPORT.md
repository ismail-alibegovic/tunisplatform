# Preview 3: everything in sight on the phone, simpler transfer, VIP explained

Branch `claude/quirky-archimedes-jqhupy`, 22 December 2026. Bookings, payment, e-mails,
indexing and the domain stay in demo mode.

## What changed for the guest

- **VIP transfer.** Four airports, one tap each: Monastir (MIR), Enfidha-Hammamet (NBE), Tunis-Carthage
  (TUN) and Djerba (DJE). Then the town, then the hotel: every hotel of that town is offered as soon as the
  field is touched and the list narrows with each letter. A hotel that is not listed is taken as typed. Also
  from hotel to airport and between two towns. The VIP page uses the same form.
- **Hotel field in the booking.** It now offers every hotel of the town, not only the first eight.
- **VIP page.** The price table is gone. Two cards explain the ordinary and the VIP day in the same four
  points: company, pace, pickup and ride. "Demo rates" is removed there, on the homepage VIP block and in
  the collections planner. The homepage VIP block says whom each day suits, without example prices.
- **Price list.** Removed from the menu, the footer and the site. An old link opens the excursions of the
  same town.
- **Popups on the phone.** Filters, booking, circuit request and the menu scroll up and down only; nothing
  inside can be wider than the popup, and the page behind stays still.
- **Homepage on the phone.** All towns, all eight kinds of day and all five times of year are on the screen
  without sliding. The current time of year stands first and says "now". Rows of photo cards have arrows and
  a count (1 / 3). The same small buttons no longer hide off the side on the excursion page, in the questions
  and in the trip planner.

## Notes

- The operator has no pickup sheet for Tunis. The hotels offered there are public names
  (`data/transfer-hotels.json`), used for the transfer form only and never with a pickup time.
- Transfer prices are on request, as before.
- The tests run in Chromium. Sideways movement on an iPhone is imitated with a touch gesture and a check that
  no field is wider than the popup; a look on a real iPhone is still worthwhile.

## Waiting for the operator

As in `PREVIEW-2-REPORT.md`, and the list of hotels in Tunis that the transfers serve.
