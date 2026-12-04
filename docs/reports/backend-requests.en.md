# Frontend notes on the API

> **To:** backend team · **From:** frontend team · **Date:** 2026-12-04
> **Compared:** the «Khan API — Full» Postman collection, the FRONTEND_BREAKING_CHANGES document, and the responses of the test environment `http://217.76.53.136:3030`.
> **How we checked:** the whole frontend is wired to the server. We ran the customer flow live (cart, confirm, my bookings, cancel) and read the admin responses with an admin account (read only). On 2026-12-04 we also called every route without a token: `401` means the route exists, `404` means it does not.

## Most important first

1. **Saving the delivery address returns 500.** No booking with delivery or collection is possible right now (item 1.1).
2. **No booking total before confirming.** The customer confirms without seeing what they will pay (item 2.1).
3. **No codes in errors.** We can only tell «phone already registered» from «account banned» and the rest by the message text (item 2.2).
4. **No public endpoint for public settings:** HQ location and address, and the general consultation number (item 2.3).
5. **For launch:** we need an HTTPS URL, the site's domain allowed in CORS, and a test account for each role (section 5).

---

## 1. Bugs

### 1.1 `PUT /bookings/cart/delivery` returns 500 with any address
- **What happens:** `PICKUP` with `SELF` works. Any option with an address (`DELIVERY` or `COLLECTION`) returns `500 Internal server error`, even with the Postman example sent verbatim (`addressText`, `latitude`, `longitude`).
- **Effect:** no booking with delivery or collection on the server. The frontend shows the error on that step and does not move on.
- **Our guess:** the HQ location or the price per km is not set in the test environment.
- **Last checked:** 2026-12-03.

### 1.2 A unit shows `RENTED` in a `CONFIRMED` booking that has not been handed over
- Per C5, a unit becomes rented when the handover is confirmed, not when the booking is confirmed. We saw this in a booking returned by `GET /admin/bookings/:id`.
- **Needed:** is this intended (the unit is locked from confirmation) or a wrong status? If intended, which status tells a «reserved» unit from one that is actually rented?

### 1.3 The confirm response has no `selfCancelDeadline`
- `POST /bookings/confirm` does not return `selfCancelDeadline`, while `GET /bookings/:id` does. So the cancel countdown does not appear on the «booking confirmed» page until we fetch the details again.
- **Needed:** the confirm response in the same shape as the details response.

---

## 2. What we are missing

| # | Needed | Why | Suggested shape (names are yours to choose) |
| --- | --- | --- | --- |
| 2.1 | **Cart price preview** before confirming | The cart summary has only `perHour` and `perDay`, so the customer sees no total for the chosen duration, no protection amount and no amount due at handover. The frontend never computes amounts, so we do not multiply price by duration ourselves | `POST /bookings/cart/preview { rentalType, duration, withProtection, withTechnician }` → `{ rentalTotal, protectionAmount, technicianFee, deliveryTotal, collectionTotal, depositTotal, grandTotal, amountDueAtHandover }`, cash amounts rounded to the nearest 5 (C33) |
| 2.2 | **A code on every error** | Errors use the NestJS default shape (`message`, `error`, `statusCode`). We need a code for specific behaviour: a «sign in» link when the phone is registered, signing out when banned, a countdown when OTP messages run out… | `{ statusCode, code, message, fields? }`. Codes we handle: `PHONE_ALREADY_REGISTERED`, `INVALID_CREDENTIALS`, `USER_BANNED`, `OTP_INVALID`, `OTP_EXPIRED`, `OTP_ATTEMPTS_EXCEEDED`, `OTP_RATE_LIMITED` (with `retryAfterSeconds`), `ITEM_UNAVAILABLE`, `CANCEL_WINDOW_EXPIRED`, `INVALID_STATE`, `AMOUNT_NOT_MULTIPLE_OF_5`, `REQUEST_ALREADY_TAKEN`, `OWN_BOOKING`, `ALREADY_PAID`, `VALIDATION_ERROR` |
| 2.3 | **Public settings** | The delivery map now opens on central Damascus because the HQ location is not available, and there is no general consultation number (there is one per tool) | `GET /config/public` (404 today) → `{ hq: { lat, lng, addressText }, consultationPhone, customerCancelWindowMinutes }` |
| 2.4 | **«My tools» for the tool owner** | The owner dashboard shows earnings only. Nothing gives their units, unit status and rental count | `GET /tool-units/my` → `[{ id, code, tool: { id, name }, status, rentalsCount }]` |
| 2.5 | **Bookings affected by a unit** | When a unit goes to `MAINTENANCE` or `LOST`, the admin must see the confirmed bookings tied to it, without cancelling them (C38) | `GET /admin/tool-units/:id/affected-bookings` (404 today). We see `PATCH /admin/tool-units/:id/status` is now deployed: please confirm its body and values |
| 2.6 | **Package availability and deposit** | The package page design has an «available» badge and the package's total deposit, and `/packages` sends neither (tools now have `availabilityStatus`, packages do not) | On `/packages` and `/packages/:id`: the package's `availabilityStatus` and `depositTotal`, and for each tool in it `availabilityStatus` and a short `description` |
| 2.7 | **Sort and filters in the catalog** | The search results design has a sort menu and an «available now only» toggle | Parameters on `GET /tools`: `sort=price_asc│price_desc│name│newest` and `availableOnly=true` |
| 2.8 | **Data to check against in the test environment** | There are no technician requests, owner earnings or payments in the environment, so we have not read their row shapes live yet | Seed a few records of each |

---

## 3. What differs from Postman or the document

We have adapted the frontend to all of these, so none of them blocks us. We need **confirmation** that each is final, or to hear if it will change.

| # | Item | In Postman or the document | On the server |
| --- | --- | --- | --- |
| 3.1 | Registration | `fullName` | Rejects the request without `firstName` and `lastName`, so the name is now required in the frontend |
| 3.2 | Password recovery | — | No separate code-check step: the code is checked together with the new password in `reset-password`, so a wrong code shows up on the last step |
| 3.3 | User data after sign-in | No `GET /me` | We use `GET /users/me` (exists, protected). Please confirm it always returns `role` |
| 3.4 | Prefix and protocol | — | No prefix (`/auth/login` directly), HTTP only |
| 3.5 | Envelope | — | Every success is `{ success, data }`, lists are `{ items, total, totalPages }`. But `/packages` and `/admin/users` return the full array without paging: will they be paged? |
| 3.6 | Image and video URLs | — | Relative (`uploads/…`); the frontend prefixes the server URL. Will they stay relative in production? |
| 3.7 | Cart summary | A `technician` object | Separate `technicianFee` and `technicianAvailable`. We accept both today: which is final? |
| 3.8 | Customer cancel window | C39: 15 minutes from sending | `selfCancelDeadline` is 30 minutes after `confirmedAt`. The frontend shows whatever the server sends, but the number contradicts C39: which one is approved? |
| 3.9 | Date filter `to=YYYY-MM-DD` | — | Read as the start of the day, so the day itself is excluded. We now send the end of the day in Damascus time. Is the whole day meant to be included? |
| 3.10 | Tool status now | — | A new `availabilityStatus` field (we have only seen `AVAILABLE`). Please send the full list of values, and the expected time a rented tool frees up (e.g. `availableAt`) so we can show «available at hh:mm» |
| 3.11 | Editing a unit | — | Accepts only `code` and `ownerCommissionRate`: the owner cannot change after creation. Is that intended? |
| 3.12 | Cash amounts | C32: multiples of 5 | The server accepts any number (prices and settings). We enforce it in the forms, but the server should reject it too |
| 3.13 | Settings values | — | The value is a string, not a number |
| 3.14 | QR code for a tool without a video | — | Returns 400 with an Arabic message. We show it as is; fine if intended |

---

## 4. Behaviour questions that need a decision

1. **Package deposit and tool quantity:** packages have a `quantity` per tool. When one tool is damaged, only its share is withheld (C13): how is its share of the package deposit worked out? And does `quantity > 1` mean more than one unit is handed over?
2. **Cart for tool owners and technicians:** C68 says they use the customer features, and Postman exposes the cart and booking to the `CUSTOMER` role. Does the server accept them?
3. **Cap on hourly rentals:** is the total of an hourly rental capped at the daily price? (An open point in the requirements document §2.3.) The frontend shows whatever the server sends either way.
4. **Token lifetimes:** how long do `accessToken` and `refreshToken` last? The frontend refreshes once on a 401, then signs the user out.
5. **Admin «today» board:** there is no `GET /admin/dashboard` (404), so we build it from five requests: `/admin/bookings` with `CONFIRMED`, then `ACTIVE`, then `ACTIVE` with `endingWithinMinutes=120`, then `overdue=true`, then `/admin/technician-assignments?status=OPEN`. Is that acceptable, or would you rather add one endpoint? And the «unfulfilled» status for a technician request (C17) is not on the server: will it be added, or should we show open requests instead?

---

## 5. For launch

- **HTTPS:** the production server URL on HTTPS. Browsers block an HTTPS site from calling an HTTP server, and the map's «my location» button also needs HTTPS.
- **CORS:** today it allows `http://localhost:5173` only. We need the site's domain added once it is decided.
- **Test accounts:** one per role (admin, technician, tool owner, customer). The admin account in Postman does not sign in. We also need permission to try write actions on the test environment (handover, return, payout); we have not tried them yet.

---

## Appendix: route check results (2026-12-04)

| Route | Result |
| --- | --- |
| `GET /tools`, `GET /packages` | 200 |
| `GET /bookings/cart`, `GET /users/me`, `GET /admin/bookings`, `GET /admin/technician-assignments`, `GET /admin/owner-earnings`, `GET /technician-requests/open`, `GET /technician-requests/my/summary`, `GET /owner-earnings/my`, `GET /payments`, `PATCH /admin/tool-units/:id/status` | 401 (exist) |
| `GET /config/public`, `GET /admin/dashboard`, `GET /admin/tool-units/:id/affected-bookings`, any route for owner units | 404 |
