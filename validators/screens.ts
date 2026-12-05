import { z } from "zod";

const swap = z.object({ from: z.string(), to: z.string() });
const named = z.object({ id: z.string(), name: z.string() });

export const guestScreen = z.object({
  pass: z
    .object({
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
