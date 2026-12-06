# Placecard: draft

> Replaces the "Pass" restaurant draft (kept in git history). Pass mixed three products: an event pass,
> a restaurant allergen profile and a kitchen display. Placecard is one of them: **event dietary and
> catering management**, the category of EventsAir, RSVPify and Auctria's catering dashboard.

## The problem

A host runs a seated dinner for 60 guests. The caterer needs **exact meal counts and every guest's
dietary requirements by a deadline**, and on the night **every special meal must reach the right
seat**. Today this is a spreadsheet, a free-text RSVP field and a printed list that goes stale the
moment someone changes their mind.

Placecard: **ask once, count right, serve the right plate to the right seat.**

Limits: it says "suits your requirements" or "no listed allergen", never "safe". Dish allergens are
only as right as the caterer enters them. Privacy: dietary needs are health or religious data. They
need the guest's consent, the caterer sees them only for this event, and reports show counts.

## Who uses it

| Role                | Who                           | Goal                                                       |
| ------------------- | ----------------------------- | ---------------------------------------------------------- |
| **Planner** (admin) | Runs the event                | Everyone replied, seated, and counted before the deadline  |
| **Guest**           | Invited person                | Reply in a minute, and trust their meal is right           |
| **Caterer**         | Head chef or catering manager | Exact counts, a prep list and a buy list, and no surprises |
| **Floor captain**   | Runs the room on the night    | Check guests in, and serve each special meal to its seat   |

## Terms (industry standard, used everywhere in the UI)

- **Event**: one dinner. Date, venue, RSVP deadline, final count deadline.
- **Guest list**: everyone invited. A guest may bring a **plus-one**.
- **Invitation** and **RSVP**: Attending, Declined, or No reply.
- **Menu**: courses (Starter, Main, Dessert), each with **options** the guest chooses from.
- **Meal choice**: the guest's option per course.
- **Dietary requirements**: chosen from a fixed list: the 14 allergens, and diets (vegetarian,
  vegan, halal, kosher, gluten-free). There's a short note for anything else, never free text alone.
- **Special meal**: a plate made for one guest because no option suits them.
- **Seating plan**: tables and seats.
- **Final count**: the numbers locked and sent to the caterer at the deadline. After that, a change is
  a **late change** the caterer must accept.
- **Catering report** (BEO, banquet event order): counts per option, special meals by table and seat.
- **Check-in** and **Served**: on the night.

## How things move (state machines)

- **Event**: Planning → Invitations sent → Final count locked → On the night → Closed.
  Locking needs every guest replied or marked No reply, and every attending guest seated.
- **Guest RSVP**: Invited → Attending or Declined. Attending → Declined is allowed until the lock;
  after it, it's a late change.
- **Guest on the night**: Expected → Checked in → (per course) Served.
- **Late change**: Requested → Accepted or Refused by the caterer.

The demo clock sits **after the RSVP deadline, before the final count**, so every journey has work
to do. The end-to-end tour moves it to the night.

## Data

| Collection       | Fields                                                                                                                                             |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `event` (global) | name, date, venue, welcome, rsvpBy, finalCountBy, status                                                                                           |
| `guests`         | name, email, user, plusOneOf, rsvp, table, seat, choices (per course), requirements (allergens, diets), note, consent, checkedIn, served (courses) |
| `tables`         | name, seats                                                                                                                                        |
| `dishes`         | name, course, kind (option or special), allergens, diets it suits, photo                                                                           |
| `ingredients`    | name, allergens, unit, perPortion, onHand (for the prep and buy lists)                                                                             |
| `changes`        | guest, what, requestedAt, status (late changes)                                                                                                    |
| `users`          | name, role (planner, guest, caterer, captain)                                                                                                      |

Rules (computed, not typed by anyone):

- An option **suits** a guest when it has none of their allergens and suits all their diets.
- A guest **needs a special meal** for a course when no option suits them, or they chose one that doesn't.
- **Counts** = attending guests per chosen option, plus special meals.
- **Prep list** = counts × recipe; **buy list** = prep minus on hand.

## Pages

**Guest** (sidebar: Invitation, My meal, Event)

- **Invitation**: event card with photo, date, venue, the planner's welcome. RSVP buttons. Plus-one
  name if allowed.
- **My meal**: for each course, the options marked for them ("suits you", "contains milk"). Dietary
  requirements form with the list and a consent checkbox. A summary of what the caterer will see.
- **On the night**: table and seat, and their meal per course.

**Planner** (sidebar: Overview, Guests, Seating, Menu, Catering report, Event settings)

- **Overview**: RSVP funnel (invited → replied → attending), countdown to the final count, who
  hasn't replied, unseated guests, and a Lock final count action.
- **Guests**: the guest list table with RSVP, meal, requirements and table. Actions: invite, remind,
  edit, mark no reply.
- **Seating**: one card per table, with seat-by-seat guests and special meal markers. Assign guests.
- **Menu**: courses and options, which the caterer fills in. The planner sees which guests each option suits.
- **Catering report**: what the caterer receives, as a preview, plus a "send to caterer" action.

**Caterer** (sidebar: Counts, Special meals, Menu & allergens, Prep & buy, Late changes)

- **Counts**: per course and option, with a chart.
- **Special meals**: the list by table and seat, with guest requirements and the assigned dish.
- **Menu & allergens**: dishes and ingredients, with an allergen matrix (dish × allergen).
- **Prep & buy**: the prep list and the buy list against stock.
- **Late changes**: accept or refuse.

**Floor captain** (sidebar: Check-in, Tables)

- **Check-in**: a searchable guest list with a Check in action and arrival progress.
- **Tables**: per table, each seat's meal for the current course, with special meal and allergy markers,
  and a Served action.

## Tours (one per journey, and one end-to-end)

1. **Guest: "Reply in a minute"**: open the invitation → RSVP Attending → declare a nut allergy and
   consent → the menu marks the almond cake → choose options → see the summary.
2. **Planner: "Get to a final count"**: overview funnel → remind the guests who haven't replied → seat
   an unseated guest → see the special meal appear → lock the final count → the catering report.
3. **Caterer: "Cook the right numbers"**: counts → special meals by seat → allergen matrix → prep
   and buy list → accept a late change.
4. **Floor captain: "The right plate to the right seat"**: check a guest in → their table → mains:
   the special meal is marked on seat 3 → serve.
5. **End to end: "One nut allergy"**: the guest's RSVP → the planner's count → the caterer's special
   meal → the captain's seat marker → served.

## Demo story

**The Harbour Foundation Gala Dinner**: 40 invited, 8 tables, 3 courses with 3 options each. Seeded
mid-way: 31 attending, 4 declined, 5 no reply, 2 unseated, 6 with requirements (nut, shellfish,
gluten, vegan, halal, and one "no reply" with a note). One user per role: planner Nadia, guest
Kenji, caterer Marco, captain Lina, plus guests to switch to.

## What carries over

- The allergen list, the "suits / contains" matcher and the photos.
- Event global, the role pages, sidebar per role (design system 1.21), the prep and buy maths.
- Gone: orders, order lines, cooks and checks, the kitchen display flow. Those belong to a
  restaurant kitchen display, a different product.

## Build order

1. Data, machines and seed. Feature scenarios for the rules: suits, special meal, counts, lock.
2. Guest pages and the guest tour.
3. Planner pages and the planner tour.
4. Caterer pages and the caterer tour.
5. Captain pages and the captain tour; the end-to-end tour.
6. Phone and desktop audits, Arabic, then publish.
