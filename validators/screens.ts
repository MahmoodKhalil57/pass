import { z } from "zod";

const named = z.object({ id: z.string(), name: z.string() });
const meal = z.object({
  course: z.string(),
  courseName: z.string(),
  kind: z.enum(["choice", "special", "unplanned", "open"]),
  name: z.string(),
});

export const eventInfo = z.object({
  name: z.string(),
  startsAt: z.string(),
  venue: z.string(),
  welcome: z.string(),
  rsvpBy: z.string(),
  finalCountBy: z.string(),
  status: z.string(),
  statusName: z.string(),
});
export type EventInfo = z.infer<typeof eventInfo>;

export const meScreen = z.object({
  event: eventInfo,
  guest: z
    .object({
      name: z.string(),
      rsvp: z.string(),
      rsvpName: z.string(),
      place: z.string(),
      allergens: z.array(named),
      diets: z.array(named),
      note: z.string(),
      consent: z.boolean(),
      served: z.array(z.string()),
      meals: z.array(meal),
    })
    .nullable(),
  courses: z.array(
    z.object({
      course: z.string(),
      courseName: z.string(),
      options: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          photo: z.string(),
          suits: z.boolean(),
          contains: z.array(z.string()),
          missing: z.array(z.string()),
          chosen: z.boolean(),
        }),
      ),
    }),
  ),
  allergenOptions: z.array(named),
  dietOptions: z.array(named),
});
export type MeScreen = z.infer<typeof meScreen>;

const guestRow = z.object({
  id: z.string(),
  name: z.string(),
  rsvp: z.string(),
  rsvpName: z.string(),
  place: z.string(),
  seated: z.boolean(),
  seat: z.number(),
  arrival: z.string(),
  needs: z.array(z.string()),
  note: z.string(),
  remindedAt: z.string(),
  served: z.array(z.string()),
  meals: z.array(meal),
});
export type GuestRow = z.infer<typeof guestRow>;

export const planScreen = z.object({
  now: z.string(),
  event: eventInfo,
  guests: z.array(guestRow),
  tables: z.array(z.object({ id: z.string(), name: z.string(), seats: z.number(), guests: z.array(guestRow) })),
  changes: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      summary: z.string(),
      requestedAt: z.string(),
      status: z.string(),
      statusName: z.string(),
    }),
  ),
  counts: z.array(
    z.object({
      course: z.string(),
      courseName: z.string(),
      open: z.number(),
      dishes: z.array(z.object({ name: z.string(), kind: z.string(), plates: z.number() })),
    }),
  ),
  matrix: z.object({
    allergens: z.array(z.string()),
    dishes: z.array(
      z.object({
        name: z.string(),
        courseName: z.string(),
        kind: z.string(),
        contains: z.array(z.boolean()),
        diets: z.array(z.string()),
      }),
    ),
  }),
  shopping: z.array(
    z.object({ name: z.string(), unit: z.string(), need: z.number(), onHand: z.number(), buy: z.number() }),
  ),
});
export type PlanScreen = z.infer<typeof planScreen>;
