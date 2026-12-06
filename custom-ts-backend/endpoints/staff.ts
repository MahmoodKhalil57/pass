import type { Endpoint, PayloadRequest } from "payload";
import { findAll, refuse, reply } from "saastemlycrm-design-system/payload";
import { movesOf, type At, type MachineConfig } from "saastemlycrm-design-system/contracts";
import { m } from "#i18n/messages.js";
import { idOf, NOW, roleOf, scalar, type Role } from "../../lib/collections.ts";
import { optionKey, t } from "../../lib/i18n.ts";
import { langOf } from "../../lib/lang.ts";
import { isCourse, strings } from "../../transformers/catering.ts";
import { currentEvent, type Row } from "../facts.ts";
import { changeFlow, eventFlow } from "../machines.ts";
import { bodyOf } from "./guest.ts";

type Handler = At<Endpoint, ["handler"]>;

const allowed = (req: PayloadRequest, roles: Role[]): Response | undefined => {
  if (!req.user) return refuse(m.err_sign_in({}, langOf(req)), 401);
  return roles.includes(roleOf(req) as Role) ? undefined : refuse(m.err_not_yours({}, langOf(req)));
};

const one = async (req: PayloadRequest, collection: string, id: unknown): Promise<Row | undefined> =>
  (await findAll(req, collection, { id: { equals: scalar(id) } }))[0];

const targetOf = (config: MachineConfig, from: unknown, event: string) =>
  movesOf(config.states[scalar(from)]?.on?.[event])[0]?.target;

const optionName = (req: PayloadRequest, group: string, value: string) =>
  t(optionKey(group, value))[langOf(req).locale];

/** Send invitations, lock the final count, open the doors, close the event. */
export const moveEvent: Handler = async (req) => {
  const no = allowed(req, ["planner"]);
  if (no) return no;
  const l = langOf(req);
  const event = await currentEvent(req);
  if (!event) return refuse(m.err_not_found({}, l), 404);
  const target = targetOf(eventFlow.config, event.status, scalar(req.routeParams?.event));
  if (!target) return refuse(m.err_move({}, l), 400);
  await req.payload.update({ collection: "events", id: event.id, data: { status: target }, req } as never);
  return reply({ message: m.done_event({ status: optionName(req, "event", target) }, l) });
};

export const remindGuests: Handler = async (req) => {
  const no = allowed(req, ["planner"]);
  if (no) return no;
  const waiting = await findAll(req, "guests", { rsvp: { equals: "No reply" } });
  for (const g of waiting)
    await req.payload.update({ collection: "guests", id: g.id, data: { remindedAt: NOW.toISOString() }, req } as never);
  return reply({ message: m.done_reminded({ count: waiting.length }, langOf(req)) });
};

/** Seat an attending guest at the first free seat. */
export const seatGuest: Handler = async (req) => {
  const no = allowed(req, ["planner"]);
  if (no) return no;
  const l = langOf(req);
  const guest = await one(req, "guests", req.routeParams?.id);
  if (!guest) return refuse(m.err_not_found({}, l), 404);
  if (guest.rsvp !== "Attending") return refuse(m.err_not_attending_staff({}, l), 400);
  if (guest.table && guest.seat) return refuse(m.err_seated({}, l), 400);
  const [tables, guests] = await Promise.all([findAll(req, "tables"), findAll(req, "guests")]);
  const taken = new Set(guests.filter((g) => g.table && g.seat).map((g) => `${idOf(g.table)}:${Number(g.seat)}`));
  const free = tables
    .toSorted((a, b) => scalar(a.name).localeCompare(scalar(b.name), undefined, { numeric: true }))
    .flatMap((tb) => Array.from({ length: Number(tb.seats) || 0 }, (_, i) => ({ table: tb, seat: i + 1 })))
    .find((s) => !taken.has(`${scalar(s.table.id)}:${s.seat}`));
  if (!free) return refuse(m.err_no_seat({}, l), 400);
  await req.payload.update({
    collection: "guests",
    id: guest.id,
    data: { table: free.table.id, seat: free.seat },
    req,
  } as never);
  return reply({
    message: m.done_seated({ name: scalar(guest.name), table: scalar(free.table.name), seat: free.seat }, l),
  });
};

export const answerChange: Handler = async (req) => {
  const no = allowed(req, ["caterer", "planner"]);
  if (no) return no;
  const l = langOf(req);
  const change = await one(req, "changes", req.routeParams?.id);
  if (!change) return refuse(m.err_not_found({}, l), 404);
  const target = targetOf(changeFlow.config, change.status, scalar(req.routeParams?.answer));
  if (!target) return refuse(m.err_move({}, l), 400);
  await req.payload.update({ collection: "changes", id: change.id, data: { status: target }, req } as never);
  return reply({ message: m.done_change({ status: optionName(req, "change", target) }, l) });
};

export const checkIn: Handler = async (req) => {
  const no = allowed(req, ["captain", "planner"]);
  if (no) return no;
  const l = langOf(req);
  const guest = await one(req, "guests", req.routeParams?.id);
  if (!guest) return refuse(m.err_not_found({}, l), 404);
  if (guest.arrival === "Checked in") return refuse(m.err_checked_in({}, l), 400);
  await req.payload.update({ collection: "guests", id: guest.id, data: { arrival: "Checked in" }, req } as never);
  return reply({ message: m.done_checked_in({ name: scalar(guest.name) }, l) });
};

export const serveCourse: Handler = async (req) => {
  const no = allowed(req, ["captain", "planner"]);
  if (no) return no;
  const l = langOf(req);
  const guest = await one(req, "guests", req.routeParams?.id);
  if (!guest) return refuse(m.err_not_found({}, l), 404);
  const course = scalar((await bodyOf(req)).course);
  if (!isCourse(course)) return refuse(m.err_course({}, l), 400);
  if (guest.arrival !== "Checked in") return refuse(m.err_not_arrived({}, l), 400);
  const served = strings(guest.served);
  if (served.includes(course)) return refuse(m.err_served({}, l), 400);
  await req.payload.update({
    collection: "guests",
    id: guest.id,
    data: { served: [...served, course] },
    req,
  } as never);
  return reply({
    message: m.done_served({ name: scalar(guest.name), course: optionName(req, "course", course) }, l),
  });
};
