import type { Endpoint, PayloadRequest } from "payload";
import { findAll, refuse, reply } from "saastemlycrm-design-system/payload";
import { movesOf, type At, type MachineConfig } from "saastemlycrm-design-system/contracts";
import { m } from "#i18n/messages.js";
import { langOf } from "../../lib/lang.ts";
import { idOf, NOW, roleOf, scalar, type Role } from "../../lib/collections.ts";
import { conflictsOf, plateOf, recipeOf, swapsOf } from "../../transformers/recipe.ts";
import { optionKey, t } from "../../lib/i18n.ts";
import { dishFor, pantry, passFor, type Row } from "../facts.ts";
import { lineFlow } from "../machines.ts";
import { bodyOf } from "./pass.ts";

type Handler = At<Endpoint, ["handler"]>;

const FLOOR: Role[] = ["waiter", "manager"];
const KITCHEN: Role[] = ["kitchen", "manager"];

const WHO: Record<string, Role[]> = {
  fire: FLOOR,
  hold: FLOOR,
  serve: FLOOR,
  return: FLOOR,
  void: FLOOR,
  start: KITCHEN,
  plate: KITCHEN,
  recheck: KITCHEN,
  refire: KITCHEN,
};

const allowed = (req: PayloadRequest, roles: Role[]): Response | undefined => {
  if (!req.user) return refuse(m.err_sign_in({}, langOf(req)), 401);
  return roles.includes(roleOf(req) as Role) ? undefined : refuse(m.err_not_yours({}, langOf(req)));
};

const get = async (req: PayloadRequest, collection: string, id: unknown): Promise<Row | undefined> =>
  (await findAll(req, collection, { id: { equals: scalar(id) } }))[0];

const move = (req: PayloadRequest, id: unknown, status: string) =>
  req.payload.update({ collection: "order-lines", id, data: { status }, req } as never);

const dishName = async (req: PayloadRequest, id: unknown) => {
  const dish = (await req.payload.findByID({
    collection: "dishes",
    id: idOf(id),
    depth: 0,
    locale: langOf(req).locale,
  } as never)) as Row;
  return scalar(dish.name);
};

export const fireOrder: Handler = async (req) => {
  const no = allowed(req, FLOOR);
  if (no) return no;
  const l = langOf(req);
  const order = await get(req, "orders", req.routeParams?.id);
  if (!order) return refuse(m.err_not_found({}, l), 404);
  if (order.status !== "Open") return refuse(m.err_closed({}, l), 400);
  const lines = await findAll(req, "order-lines", {
    and: [{ order: { equals: order.id } }, { status: { equals: "Draft" } }],
  });
  const blocked: string[] = [];
  let count = 0;
  for (const line of lines)
    try {
      await move(req, line.id, "Fired");
      count++;
    } catch (e) {
      if ((e as { status?: number }).status !== 400) throw e;
      blocked.push(`${await dishName(req, line.dish)} (${(e as Error).message})`);
    }
  if (!blocked.length) return reply({ message: m.done_fired({ count }, l) });
  const message = m.done_not_fired({ count, list: blocked.join("; ") }, l);
  return count ? reply({ message }) : refuse(message, 400);
};

export const addLine: Handler = async (req) => {
  const no = allowed(req, FLOOR);
  if (no) return no;
  const l = langOf(req);
  const body = await bodyOf(req);
  const order = await get(req, "orders", body.order);
  const dish = await get(req, "dishes", body.dish);
  if (!order || !dish) return refuse(m.err_not_found({}, l), 404);
  if (order.status !== "Open") return refuse(m.err_closed({}, l), 400);
  const seat = Number(body.seat);
  if (!Number.isInteger(seat) || seat < 1 || seat > Number(order.guests)) return refuse(m.err_seat({}, l), 400);
  const table = await get(req, "tables", idOf(order.table));
  const line = (await req.payload.create({
    collection: "order-lines",
    data: {
      title: `${scalar(table?.name)}, seat ${seat}, ${scalar(dish.name)}`,
      order: order.id,
      dish: dish.id,
      seat,
      status: "Draft",
    },
    req,
  } as never)) as Row;
  return reply({ message: m.done_added({}, l), id: line.id });
};

export const checkLine: Handler = async (req) => {
  const no = allowed(req, KITCHEN);
  if (no) return no;
  const l = langOf(req);
  const line = await get(req, "order-lines", req.routeParams?.id);
  if (!line) return refuse(m.err_not_found({}, l), 404);
  if (line.status !== "Cooking") return refuse(m.err_not_cooking({}, l), 400);
  const user = req.user as unknown as { id: string; name?: string };
  if (idOf(line.cook) === user.id) return refuse(m.err_own_check({}, l), 400);
  const pass = await passFor(req, line.order, line.seat);
  if (!pass) return refuse(m.err_no_pass({}, l), 400);
  if (!pass.confirmed) return refuse(m.err_unconfirmed({}, l), 400);
  if ((await bodyOf(req)).version !== pass.version) return refuse(m.entry_stale({}, l), 400);
  const plate = plateOf(recipeOf(await dishFor(req, line.dish)), swapsOf(line.swaps));
  if (conflictsOf(plate, await pantry(req), pass.allergens).length) return refuse(m.err_conflict({}, l), 400);
  await req.payload.update({
    collection: "order-lines",
    id: line.id,
    data: {
      checkedBy: user.id,
      checkedName: user.name,
      checkedAt: NOW.toISOString(),
      checkedVersion: pass.version,
    },
    req,
  } as never);
  return reply({ message: m.done_checked({}, l) });
};

export const moveLine: Handler = async (req) => {
  const event = scalar((await bodyOf(req)).event);
  const no = allowed(req, WHO[event] ?? []);
  if (no) return no;
  const l = langOf(req);
  const line = await get(req, "order-lines", req.routeParams?.id);
  if (!line) return refuse(m.err_not_found({}, l), 404);
  const config: MachineConfig = lineFlow.config;
  const [target] = movesOf(config.states[scalar(line.status)]?.on?.[event]);
  if (!target) return refuse(m.err_move({}, l), 400);
  await move(req, line.id, target.target);
  const status = t(optionKey("line", target.target))[l.locale];
  return reply({ message: m.done_moved({ dish: await dishName(req, line.dish), status }, l) });
};
