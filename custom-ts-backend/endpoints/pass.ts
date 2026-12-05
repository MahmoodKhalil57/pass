import type { Endpoint, PayloadRequest } from "payload";
import { findAll, refuse, reply } from "saastemlycrm-design-system/payload";
import type { At } from "saastemlycrm-design-system/contracts";
import { m } from "#i18n/messages.js";
import { langOf } from "../../lib/lang.ts";
import { roleOf, scalar } from "../../lib/collections.ts";
import { isAllergen } from "../../transformers/allergens.ts";
import { readWordsFor } from "../../transformers/reader.ts";
import type { Row } from "../facts.ts";

type Handler = At<Endpoint, ["handler"]>;

export const bodyOf = async (req: PayloadRequest): Promise<Row> => {
  try {
    return ((await req.json?.()) ?? {}) as Row;
  } catch {
    return {};
  }
};

const mine = async (req: PayloadRequest): Promise<Row | Response> => {
  const l = langOf(req);
  if (!req.user) return refuse(m.err_sign_in({}, l), 401);
  if (roleOf(req) !== "guest") return refuse(m.err_not_yours({}, l));
  const [pass] = await findAll(req, "passes", {
    and: [{ guest: { equals: req.user.id } }, { status: { not_equals: "Expired" } }],
  });
  return pass ?? refuse(m.err_no_pass({}, l), 404);
};

const save = (req: PayloadRequest, pass: Row, data: Row) =>
  req.payload.update({ collection: "passes", id: pass.id, data, req } as never);

export const readWords: Handler = async (req) => {
  const pass = await mine(req);
  if (pass instanceof Response) return pass;
  const l = langOf(req);
  const words = scalar((await bodyOf(req)).words)
    .trim()
    .slice(0, 500);
  if (!words) return refuse(m.err_words({}, l), 400);
  await save(req, pass, { words, suggested: readWordsFor(words), status: "Draft" });
  return reply({ message: m.pass_read({}, l) });
};

export const confirmPass: Handler = async (req) => {
  const pass = await mine(req);
  if (pass instanceof Response) return pass;
  const l = langOf(req);
  const body = await bodyOf(req);
  if (body.consent !== true) return refuse(m.err_consent({}, l), 400);
  const allergens = body.allergens ?? [];
  if (!Array.isArray(allergens) || !allergens.every(isAllergen)) return refuse(m.err_unknown_allergen({}, l), 400);
  if (pass.status !== "Draft") return refuse(m.err_confirmed({}, l), 400);
  await save(req, pass, { allergens, status: "Confirmed" });
  return reply({ message: m.pass_saved({}, l) });
};

export const revisePass: Handler = async (req) => {
  const pass = await mine(req);
  if (pass instanceof Response) return pass;
  await save(req, pass, { status: "Draft", suggested: pass.allergens });
  return reply({ message: m.pass_reopened({}, langOf(req)) });
};

const byAdmin = (req: PayloadRequest): Response | undefined => {
  const l = langOf(req);
  if (!req.user) return refuse(m.err_sign_in({}, l), 401);
  return roleOf(req) === "manager" ? undefined : refuse(m.err_not_yours({}, l));
};

const one = async (req: PayloadRequest, collection: string, id: unknown): Promise<Row | undefined> =>
  (await findAll(req, collection, { id: { equals: scalar(id) } }))[0];

const active = (req: PayloadRequest, where: Record<string, unknown>) =>
  findAll(req, "passes", { and: [where, { status: { not_equals: "Expired" } }] });

const issue = async (req: PayloadRequest, from: { guest: unknown; order: Row; seat: number; language: unknown }) => {
  const table = await one(req, "tables", from.order.table);
  return req.payload.create({
    collection: "passes",
    data: {
      title: `${scalar(table?.name)}, seat ${from.seat}`,
      order: from.order.id,
      seat: from.seat,
      guest: from.guest,
      language: scalar(from.language) || "en",
      words: "",
      suggested: [],
      allergens: [],
      version: 0,
      status: "Draft",
    },
    req,
  } as never);
};

export const expirePass: Handler = async (req) => {
  const no = byAdmin(req);
  if (no) return no;
  const l = langOf(req);
  const pass = await one(req, "passes", req.routeParams?.id);
  if (!pass) return refuse(m.err_not_found({}, l), 404);
  if (pass.status === "Expired") return refuse(m.err_expired({}, l), 400);
  await save(req, pass, { status: "Expired" });
  return reply({ message: m.done_pass_expired({ pass: scalar(pass.title) }, l) });
};

export const reissuePass: Handler = async (req) => {
  const no = byAdmin(req);
  if (no) return no;
  const l = langOf(req);
  const pass = await one(req, "passes", req.routeParams?.id);
  if (!pass) return refuse(m.err_not_found({}, l), 404);
  if (pass.status === "Expired") return refuse(m.err_expired({}, l), 400);
  const order = await one(req, "orders", pass.order);
  if (!order) return refuse(m.err_not_found({}, l), 404);
  await save(req, pass, { status: "Expired" });
  await issue(req, { guest: pass.guest, order, seat: Number(pass.seat), language: pass.language });
  return reply({ message: m.done_pass_reissued({ pass: scalar(pass.title) }, l) });
};

export const issuePass: Handler = async (req) => {
  const no = byAdmin(req);
  if (no) return no;
  const l = langOf(req);
  const body = await bodyOf(req);
  const guest = await one(req, "users", body.guest);
  if (!guest || guest.role !== "guest") return refuse(m.err_not_guest({}, l), 400);
  const [orderId, seatText] = scalar(body.seat).split(":");
  const order = await one(req, "orders", orderId);
  if (!order) return refuse(m.err_not_found({}, l), 404);
  if (order.status !== "Open") return refuse(m.err_closed({}, l), 400);
  const seat = Number(seatText);
  if (!Number.isInteger(seat) || seat < 1 || seat > Number(order.guests)) return refuse(m.err_seat({}, l), 400);
  if ((await active(req, { guest: { equals: guest.id } })).length) return refuse(m.err_has_pass({}, l), 400);
  if ((await active(req, { and: [{ order: { equals: order.id } }, { seat: { equals: seat } }] })).length)
    return refuse(m.err_seat_taken({}, l), 400);
  await issue(req, { guest: guest.id, order, seat, language: body.language });
  return reply({ message: m.done_pass_issued({ name: scalar(guest.name) }, l) });
};
