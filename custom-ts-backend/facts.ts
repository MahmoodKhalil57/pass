import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, PayloadRequest } from "payload";
import { findAll } from "saastemlycrm-design-system/payload";
import { idOf, NOW, roleOf, scalar } from "../lib/collections.ts";
import {
  conflictsOf,
  judge,
  pantryOf,
  plateOf,
  recipeOf,
  strings,
  swapsOf,
  type Pantry,
} from "../transformers/recipe.ts";

export type Row = Record<string, unknown>;

export interface PassFacts {
  confirmed: boolean;
  version: number;
  allergens: string[];
}

export interface LineFacts {
  available: boolean;
  pass?: PassFacts;
  conflict: boolean;
}

const factsOf = (req: PayloadRequest): Row => (req.context ??= {});

export const lineFactsOf = (req: PayloadRequest) => factsOf(req).line as LineFacts | undefined;
export const orderFactsOf = (req: PayloadRequest) => factsOf(req).lines as string[] | undefined;
export const tableFactsOf = (req: PayloadRequest) => factsOf(req).openOrders as number | undefined;

const seeding = (req: PayloadRequest) => Boolean(req.context?.seed);

export async function passFor(req: PayloadRequest, order: unknown, seat: unknown): Promise<PassFacts | undefined> {
  const [pass] = await findAll(req, "passes", {
    and: [{ order: { equals: idOf(order) } }, { seat: { equals: seat } }, { status: { not_equals: "Expired" } }],
  });
  if (!pass) return undefined;
  return {
    confirmed: pass.status === "Confirmed",
    version: Number(pass.version) || 0,
    allergens: strings(pass.allergens),
  };
}

export const pantry = async (req: PayloadRequest): Promise<Pantry> => pantryOf(await findAll(req, "ingredients"));

export const dishFor = async (req: PayloadRequest, id: unknown) =>
  (await req.payload.findByID({ collection: "dishes", id: idOf(id), depth: 0 } as never)) as Row;

const NO_CHECK = { checkedBy: null, checkedName: null, checkedAt: null, checkedVersion: null };

const CLEARED = { cook: null, cookName: null, approvedBy: null, ...NO_CHECK };

export const lineFacts: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, req }) => {
  if (seeding(req) || !data) return data;
  if (operation === "create") return { ...data, ...CLEARED, swaps: [], status: "Draft" };
  const before = (originalDoc ?? {}) as Row;
  const from = scalar(before.status);
  const to = scalar(data.status) || from;
  const out: Row = { ...data };
  const dish = await dishFor(req, before.dish);
  const pass = await passFor(req, before.order, before.seat);
  const stock = await pantry(req);
  const recipe = recipeOf(dish);
  const user = req.user as { id?: string; name?: string } | null;
  if (to === "Fired" && from !== "Fired")
    Object.assign(out, CLEARED, {
      swaps: judge(recipe, stock, pass?.allergens ?? []).swaps,
      dueAt: new Date(NOW.getTime() + Number(dish.minutes ?? 0) * 60_000).toISOString(),
    });
  if (to === "Cooking" && from === "Fired") Object.assign(out, { cook: user?.id, cookName: user?.name });
  if (to === "Cooking" && from === "Ready") Object.assign(out, NO_CHECK);
  if (to === "Void" && from !== "Void") out.approvedBy = roleOf(req) === "manager" ? user?.id : null;
  const plate = plateOf(recipe, swapsOf("swaps" in out ? out.swaps : before.swaps));
  const facts: LineFacts = {
    available: dish.available !== false,
    pass,
    conflict: conflictsOf(plate, stock, pass?.allergens ?? []).length > 0,
  };
  factsOf(req).line = facts;
  return out;
};

export const passFacts: CollectionBeforeChangeHook = ({ data, originalDoc, operation, req }) => {
  if (seeding(req) || !data || operation !== "update") return data;
  const before = (originalDoc ?? {}) as Row;
  if (data.status === "Confirmed" && before.status === "Draft")
    return { ...data, version: (Number(before.version) || 0) + 1 };
  if (data.status === "Expired" && before.status !== "Expired")
    return { ...data, words: "", suggested: [], allergens: [] };
  return data;
};

export const orderFacts: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, req }) => {
  if (seeding(req) || operation !== "update") return data;
  const lines = await findAll(req, "order-lines", { order: { equals: (originalDoc as Row).id } });
  factsOf(req).lines = lines.map((l) => scalar(l.status));
  return data;
};

export const tableFacts: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, req }) => {
  if (seeding(req) || operation !== "update") return data;
  const open = await findAll(req, "orders", {
    and: [{ table: { equals: (originalDoc as Row).id } }, { status: { in: ["Open", "Bill requested"] } }],
  });
  factsOf(req).openOrders = open.length;
  return data;
};

export const eraseOnClose: CollectionAfterChangeHook = async ({ doc, req }) => {
  const order = doc as Row;
  if (seeding(req) || !["Paid", "Cancelled"].includes(scalar(order.status))) return order;
  const passes = await findAll(req, "passes", {
    and: [{ order: { equals: order.id } }, { status: { not_equals: "Expired" } }],
  });
  for (const p of passes)
    await req.payload.update({ collection: "passes", id: p.id, data: { status: "Expired" }, req } as never);
  return order;
};
