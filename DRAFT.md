# Pass: draft

> **Built so far (the allergen path):** sign-in, collections, the four machines with real guards, the
> guest, waiter and kitchen screens, 17 scenarios and a 10-stop tour. Not built: owner screen, bill
> and payments, reservations, table QR link, live AI reader. Where this draft and the code differ,
> the code is right: a recipe lives on its dish, a pass is found by order and seat, and firing
> refuses conflicts for everyone.

A restaurant where **the guest is part of the system**. The guest's dietary needs become a pass
that rewrites the menu, controls the kitchen and comes back as proof with the plate.
The story: **one sea bass with a nut allergy, followed across four screens.**

## The twist: a pass that plates answer to

1. **Say it once.** The guest scans the table code and types or speaks, in any language.
2. **AI suggests, the guest confirms.** AI maps the words to the restaurant's fixed allergen list.
   Unsure means ask, never guess. Without AI, the guest ticks the list.
3. **The menu rewrites itself.** Each dish is No listed conflict, Can be changed (with the swap) or Conflict.
   This is computed from recipes, not by AI.
4. **The kitchen can't ignore it.** No firing against a conflict; no plating or serving without a
   second person's check of the current pass.
5. **The plate carries proof.** The guest sees the change, cook, checker and time in their language.
6. **The owner learns.** Which ingredients block the most orders, and what swapping one would open.

Promise: **AI interprets. Rules decide. People verify.**

Limits: it says "checked" or "no listed conflict", never "safe". Shared fryers and traces are shown as
warnings. Recipes are only as right as the kitchen enters them.
Privacy: allergies are health data. A pass needs consent, belongs to one visit, and its personal
text is erased when the order closes. The owner sees only counts, and no group under 5 guests.

Demo clock: Friday 2026-11-20, 19:40. Restaurant: "Sal", 14 tables, 22 dishes, 4 stations.

## Collections

`$` marks fields only owner and manager can read.

| Collection          | Fields                                                                                                                                                         | Notes                                                   |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `users`             | name, role, station, section, language                                                                                                                         | roles: `waiter`, `kitchen`, `manager`, `owner`, `guest` |
| `tables`            | number, section, seats, status, waiter                                                                                                                         | machine: `tableStatus`                                  |
| `dishes`            | name (localized), course, station, price, cost `$`, minutes, photo, available                                                                                  | `available: false` is "86'd"                            |
| `ingredients`       | name (localized), allergens, traces                                                                                                                            | the source of every conflict                            |
| `recipes`           | dish, ingredients, swaps (from, to)                                                                                                                            | swaps are written by the kitchen, not AI                |
| `passes`            | order, seat, language, words, allergens, version, status, confirmedAt                                                                                          | machine: `passStatus`; version rises on every confirm   |
| `modifiers`         | name (localized), dishes, priceDelta, costDelta `$`                                                                                                            | "no butter", "extra bread"                              |
| `orders`            | number, table, waiter, guests, openedAt, status, total, paid                                                                                                   | machine: `orderStatus`; total and paid are computed     |
| `order-lines`       | order, seat, dish, course, modifiers, pass, swaps, status, firedAt, dueAt, cook, checkedBy, checkedAt, checkedVersion, approvedBy, voidReason, price, cost `$` | machine: `lineStatus`                                   |
| `payments`          | order, amount, method, tip, at                                                                                                                                 |                                                         |
| `stations` (global) | name, lead, capacity                                                                                                                                           | grill, pan, cold, pastry                                |

`order-lines` is its own collection because each dish moves on its own, and `moveHook` guards a
top-level field. Price and cost are copied onto the line when it is fired, so later menu edits
don't rewrite history.

## State machines

- `business-sm/lines.json`: Draft → Held/Fired → Cooking → Ready → Served, plus Returned and Void
- `business-sm/orders.json`: Open → Bill requested → Paid, or Cancelled
- `business-sm/passes.json`: Draft → Confirmed → Expired; changing it returns it to Draft
- `business-sm/tables.json`: Free → Reserved → Seated → Needs clearing → Free

| Guard             | True when                                                                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `clearToFire`     | the dish is available and, if the line has a pass, it is Confirmed and the recipe after swaps has no conflict                |
| `guestConfirmed`  | the signed-in guest owns the pass and confirmed its current allergens                                                        |
| `allergenChecked` | the line has no pass, or the pass is Confirmed, `checkedBy` differs from `cook`, and `checkedVersion` is its current version |
| `managerApproved` | `approvedBy` is a manager or owner                                                                                           |
| `nothingPending`  | every line is Served or Void                                                                                                 |
| `paidInFull`      | payments total at least the bill                                                                                             |
| `everyLineVoid`   | every line is Void                                                                                                           |
| `orderSettled`    | the table has no Open or Bill requested order                                                                                |

Rules the guards rely on:

- `cook`, `checkedBy`, `approvedBy` and their times are written from the signed-in user by custom
  endpoints, never accepted from the client. Otherwise a cook could forge the check.
- Every move into Fired clears `cook`, `checkedBy`, `checkedAt`, `checkedVersion` and `approvedBy`. A re-cooked
  dish must be checked again.
- `beforeChange` runs `moveHook`; creates must be forced to the initial state, since `moveHook`
  only checks updates.
- A guest can change a pass at any time. Earlier checks then stop counting, and a Ready dish can't
  be served until it is checked again, cooked again or voided.
- Firing against an unresolved conflict has no override, not even for a manager. Offer another dish.

## Screens

Each is the home page (`/`) for its role, using `visible` by role as Golden Sea does.

### Guest, own phone

| Widget  | Kind                   | Shows                                                         |
| ------- | ---------------------- | ------------------------------------------------------------- |
| My pass | `ask` + `form`         | what they said, the suggested allergens, "Yes, that is right" |
| My menu | `choice` + `tiles`     | each dish's result, its swap, and any trace warning           |
| My dish | `machine` + `timeline` | where it is, what changed, who cooked and checked it          |

### Waiter, phone

| Widget            | Kind               | Shows                                                                          |
| ----------------- | ------------------ | ------------------------------------------------------------------------------ |
| Ready to serve    | `list`             | Ready lines in their section, with Serve                                       |
| My tables         | `list`             | status, guests, minutes since the last action                                  |
| Order for table N | `entries`          | one entry per seat: dishes, allergies as error tags; "Fire starters and mains" |
| Menu              | `choice` + `tiles` | course switch, dish cards with Add; 86'd dishes disabled with a reason         |
| Bill              | `document`         | printable bill, split by seat                                                  |

### Kitchen, wall display

| Widget                   | Kind              | Shows                                                                                           |
| ------------------------ | ----------------- | ----------------------------------------------------------------------------------------------- |
| Table N (one per ticket) | `countdown.each`  | one countdown per dish; allergy as an alert; Start / Plate / Confirm nut-free; tinted when late |
| All day                  | `stats`           | "6 sea bass, 4 ribeye" across open tickets                                                      |
| Station load             | `gauges`          | cooking against capacity                                                                        |
| 86 board                 | collection `list` | availability switch per dish                                                                    |

No prices anywhere. Tickets sort by earliest due time.

### Owner, desktop

| Widget                | Kind                 | Shows                                                           |
| --------------------- | -------------------- | --------------------------------------------------------------- |
| Tonight's profit      | `waterfall`          | sales − food − voids − discounts                                |
| Guests we turned away | `funnel` + `treemap` | menu views blocked, by ingredient; what a swap opens            |
| Menu map              | `quadrant`           | portions sold × margin per portion                              |
| Change the price      | `whatif`             | price and portions lost → tonight's profit, break-even portions |
| Table turns           | `bullet`             | minutes per table against target                                |
| Busy nights           | `heatmap`            | covers per day (the block takes days, not hours)                |
| Waiting for a manager | `list`               | voids to approve                                                |

## Tour

`tour-sm/01-friday.json`: 14 stops, 5 people (guest, Lina waiter, Marco and Yuki kitchen, Omar owner).
It changes data, so it needs "Reset to seed" before it is replayed.

Seed needs: table 7 seated with draft lines, seat 2's sea bass with a nut pass still in Draft and an AI reply saved for the tour (so it runs without a model), sea bass as the
best seller with the lowest margin, and 30 nights of history for the heatmap.

## Scenarios to test

1. A cook can't plate a dish with an allergy they haven't had checked.
2. A cook can't check their own dish.
3. Cooking again removes the earlier check.
4. A waiter can't fire an 86'd dish.
5. Voiding a dish that is cooking needs a manager; before that it doesn't.
6. A bill can't be requested while a dish is pending.
7. AI can suggest a pass but can never confirm one.
8. A dish that conflicts with a confirmed pass can't be fired, even by a manager.
9. Changing a pass stops a plated dish from being served until it is checked again.
10. A closed order leaves no allergy text behind.
11. Guests, waiters and kitchen never receive a cost from the API.

## Gaps in the stack

| Gap                                               | Effect                                            | First version                                                                                               |
| ------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| No logged-out page found                          | a real guest can't open the table link            | a seeded `guest` user per table; later a signed table link                                                  |
| Only English and Arabic interface text            | other guests need translated text                 | Japanese for the tour pass only, stored in the seed                                                         |
| The browser backend keeps one session per browser | three roles can't be open side by side            | switch user in the tour; real side-by-side on `cf-runner`, which needs separate browser profiles or devices |
| No refresh between tabs found                     | a ticket won't appear on another screen by itself | reload on user switch; later a change event that refetches widgets                                          |
| No full-screen mode found for the dashboard       | the wall still shows app navigation               | accept it, then add a kiosk option to `app-shell`                                                           |
| Countdown ticks each minute                       | no seconds                                        | fine for a kitchen                                                                                          |

## Build order

1. Scaffold from OmniSaaS, collections, seed, machines with guards and hooks
2. Scenarios 1–11
3. Guest screen, then kitchen, waiter and owner
4. Arabic, theme and tour
5. Live refresh and kiosk mode
