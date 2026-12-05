import { z } from "zod";

const swap = z.object({ from: z.string(), to: z.string() });
const named = z.object({ id: z.string(), name: z.string() });

export const eventInfo = z.object({
  name: z.string(),
  startsAt: z.string(),
  venue: z.string(),
  welcome: z.string(),
  notice: z.string(),
  covers: z.number(),
});
export type EventInfo = z.infer<typeof eventInfo>;

export const guestScreen = z.object({
  event: eventInfo,
  pass: z
    .object({
      title: z.string(),
      seat: z.number(),
      status: z.string(),
      words: z.string(),
      suggested: z.array(named),
      allergens: z.array(named),
      options: z.array(named),
    })
    .nullable(),
  menu: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      course: z.string(),
      courseName: z.string(),
      available: z.boolean(),
      result: z.enum(["clear", "change", "conflict", "unknown"]),
      swaps: z.array(swap),
      blocked: z.array(z.string()),
      traces: z.array(z.string()),
    }),
  ),
  dishes: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      status: z.string(),
      statusName: z.string(),
      proof: z.array(z.string()),
      checked: z.boolean(),
    }),
  ),
});
export type GuestScreen = z.infer<typeof guestScreen>;

const line = z.object({
  id: z.string(),
  dish: z.string(),
  seat: z.number(),
  status: z.string(),
  statusName: z.string(),
  dueAt: z.string().optional(),
  cook: z.string(),
  checker: z.string(),
  checked: z.boolean(),
  stale: z.boolean(),
  conflict: z.boolean(),
  swaps: z.array(swap),
  traces: z.array(z.string()),
  pass: z.object({ confirmed: z.boolean(), version: z.number(), allergens: z.array(z.string()) }).nullable(),
});
export type Line = z.infer<typeof line>;

export const serviceScreen = z.object({
  now: z.string(),
  orders: z.array(z.object({ id: z.string(), table: z.string(), lines: z.array(line) })),
});
export type ServiceScreen = z.infer<typeof serviceScreen>;

const plate = z.object({ name: z.string(), status: z.string(), statusName: z.string(), conflict: z.boolean() });

export const guestsScreen = z.object({
  rows: z.array(
    z.object({
      table: z.string(),
      seat: z.number(),
      guest: z.string(),
      status: z.string(),
      statusName: z.string(),
      words: z.string(),
      allergens: z.array(z.string()),
      plates: z.array(plate),
    }),
  ),
});
export type GuestsScreen = z.infer<typeof guestsScreen>;

export const planScreen = z.object({
  covers: z.number(),
  seated: z.number(),
  dishes: z.array(
    z.object({
      name: z.string(),
      courseName: z.string(),
      served: z.number(),
      waiting: z.number(),
      cooking: z.number(),
      forecast: z.number(),
    }),
  ),
  stock: z.array(
    z.object({
      name: z.string(),
      unit: z.string(),
      need: z.number(),
      onHand: z.number(),
      buy: z.number(),
    }),
  ),
  allergens: z.array(z.object({ name: z.string(), guests: z.number() })),
});
export type PlanScreen = z.infer<typeof planScreen>;

export const passesScreen = z.object({
  passes: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      guest: z.string(),
      language: z.string(),
      status: z.string(),
      statusName: z.string(),
      allergens: z.array(z.string()),
      version: z.number(),
    }),
  ),
  guests: z.array(named),
  seats: z.array(named),
  languages: z.array(named),
});
export type PassesScreen = z.infer<typeof passesScreen>;
