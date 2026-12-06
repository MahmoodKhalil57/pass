import type { CollectionBeforeChangeHook, PayloadRequest } from "payload";
import { findAll } from "saastemlycrm-design-system/payload";
import { NOW, scalar } from "../lib/collections.ts";

export type Row = Record<string, unknown>;

const factsOf = (req: PayloadRequest): Row => (req.context ??= {});
const seeding = (req: PayloadRequest) => Boolean(req.context?.seed);

export const eventReady = (req: PayloadRequest) => factsOf(req).ready === true;
export const doorsOpen = (req: PayloadRequest) => factsOf(req).doorsOpen === true;

export const currentEvent = async (req: PayloadRequest): Promise<Row | undefined> => (await findAll(req, "events"))[0];

/** A guest who is coming but has no seat yet. */
export const unseated = (g: Row) => g.rsvp === "Attending" && (!g.table || !g.seat);

/** The final count can be locked once the reply-by date has passed and every attending guest has a seat. */
export const eventFacts: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, req }) => {
  if (seeding(req) || operation !== "update") return data;
  const event = (originalDoc ?? {}) as Row;
  const closed = NOW.getTime() > new Date(scalar(event.rsvpBy)).getTime();
  const guests = await findAll(req, "guests", { rsvp: { equals: "Attending" } });
  factsOf(req).ready = closed && !guests.some(unseated);
  return data;
};

/** Guests are checked in only once the doors are open. */
export const guestFacts: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (seeding(req) || operation !== "update") return data;
  factsOf(req).doorsOpen = (await currentEvent(req))?.status === "On the night";
  return data;
};
