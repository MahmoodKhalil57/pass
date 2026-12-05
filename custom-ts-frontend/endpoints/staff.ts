import type { At } from "saastemlycrm-design-system/contracts";
import { findAll, refuse, reply, type ViewEndpoint, type ViewRequest } from "saastemlycrm-design-system/payload";
import { m } from "#i18n/messages.js";
import { idOf, roleOf, scalar, type Role } from "../../lib/collections.ts";
import { optionKey, t } from "../../lib/i18n.ts";
import { langOf } from "../../lib/lang.ts";
import { ALLERGENS, allergenName } from "../../transformers/allergens.ts";
import { conflictsOf, pantryOf, plateOf, recipeOf, strings, swapsOf } from "../../transformers/recipe.ts";
import { guestsScreen, passesScreen, planScreen } from "../../validators/screens.ts";
import { byId, COURSES, eventOf, names, statusName } from "./screens.ts";

type Handler = At<ViewEndpoint, ["handler"]>;
type Row = Record<string, unknown>;

const only = (req: ViewRequest, roles: Role[]): Response | undefined => {
  const l = langOf(req);
  if (!req.user) return refuse(m.err_sign_in({}, l), 401);
  return roles.includes(roleOf(req) as Role) ? undefined : refuse(m.err_not_yours({}, l));
};

const KITCHEN: Role[] = ["kitchen", "manager"];
const WAITING = ["Draft", "Held", "Fired"];
const COOKING = ["Cooking", "Ready", "Returned"];
const option = (req: ViewRequest, group: string, value: string) => t(optionKey(group, value))[langOf(req).locale];
const seatOf = (x: Row) => `${idOf(x.order)}:${Number(x.seat)}`;

/** Every seat at an open table, with its guest, their pass, and what they ordered. */
export const kitchenGuests: Handler = async (req) => {
  const no = only(req, KITCHEN);
  if (no) return no;
  const [orders, tables, passes, lines, dishes, ingredients, users] = await Promise.all([
    findAll(req, "orders", { status: { equals: "Open" } }),
    findAll(req, "tables"),
    findAll(req, "passes", { status: { not_equals: "Expired" } }),
    findAll(req, "order-lines", { status: { not_equals: "Void" } }),
    findAll(req, "dishes"),
    findAll(req, "ingredients"),
    findAll(req, "users"),
  ]);
  const table = byId(tables);
  const dish = byId(dishes);
  const user = byId(users);
  const pantry = pantryOf(ingredients);
  const pass = new Map(passes.map((p) => [seatOf(p), p]));
  const rows = orders.flatMap((o) =>
    Array.from({ length: Number(o.guests) || 0 }, (_, i) => {
      const seat = i + 1;
      const p = pass.get(`${scalar(o.id)}:${seat}`);
      const avoid = p?.status === "Confirmed" ? strings(p.allergens) : [];
      return {
        table: scalar(table.get(idOf(o.table) ?? "")?.name),
        seat,
        guest: p ? scalar(user.get(idOf(p.guest) ?? "")?.name) : "",
        status: p ? scalar(p.status) : "None",
        statusName: p ? option(req, "pass", scalar(p.status)) : m.guests_no_pass(),
        words: scalar(p?.words),
        allergens: names(req, avoid),
        plates: lines
          .filter((x) => idOf(x.order) === o.id && Number(x.seat) === seat)
          .map((x) => {
            const d = dish.get(idOf(x.dish) ?? "") ?? {};
            const plate = plateOf(recipeOf(d), swapsOf(x.swaps));
            return {
              name: scalar(d.name),
              status: scalar(x.status),
              statusName: statusName(req, scalar(x.status)),
              conflict: conflictsOf(plate, pantry, avoid).length > 0,
            };
          }),
      };
    }),
  );
  return reply(
    guestsScreen.parse({
      rows: rows.toSorted((a, b) => a.table.localeCompare(b.table, undefined, { numeric: true }) || a.seat - b.seat),
    }),
  );
};

/** What the kitchen has cooked, has to cook, and has to buy for the guests still to come. */
export const kitchenPlan: Handler = async (req) => {
  const no = only(req, KITCHEN);
  if (no) return no;
  const [orders, passes, lines, dishes, ingredients, event] = await Promise.all([
    findAll(req, "orders", { status: { not_equals: "Cancelled" } }),
    findAll(req, "passes", { status: { equals: "Confirmed" } }),
    findAll(req, "order-lines", { status: { not_equals: "Void" } }),
    findAll(req, "dishes"),
    findAll(req, "ingredients"),
    eventOf(req),
  ]);
  const live = new Set(orders.map((o) => scalar(o.id)));
  const counted = lines.filter((x) => live.has(idOf(x.order) ?? ""));
  const seated = orders.reduce((n, o) => n + (Number(o.guests) || 0), 0);
  const still = Math.max(0, event.covers - seated);
  const need = new Map<string, number>();
  const use = (ids: string[], plates: number) => {
    for (const id of ids) need.set(id, (need.get(id) ?? 0) + plates);
  };
  const course = (d: Row) => COURSES.indexOf(scalar(d.course));
  const rows = dishes
    .toSorted((a, b) => course(a) - course(b))
    .map((d) => {
      const mine = counted.filter((x) => idOf(x.dish) === d.id);
      const waiting = mine.filter((x) => WAITING.includes(scalar(x.status)));
      const forecast = seated ? Math.round((mine.length / seated) * still) : 0;
      for (const x of waiting) use(plateOf(recipeOf(d), swapsOf(x.swaps)), 1);
      use(recipeOf(d).ingredients, forecast);
      return {
        name: scalar(d.name),
        courseName: option(req, "course", scalar(d.course)),
        served: mine.filter((x) => x.status === "Served").length,
        waiting: waiting.length,
        cooking: mine.filter((x) => COOKING.includes(scalar(x.status))).length,
        forecast,
      };
    });
  const stock = ingredients
    .map((i) => {
      const amount = (need.get(scalar(i.id)) ?? 0) * (Number(i.perPlate) || 0);
      const onHand = Number(i.onHand) || 0;
      return {
        name: scalar(i.name),
        unit: option(req, "unit", scalar(i.unit) || "g"),
        need: amount,
        onHand,
        buy: Math.max(0, amount - onHand),
      };
    })
    .filter((s) => s.need > 0)
    .toSorted((a, b) => b.buy - a.buy || a.name.localeCompare(b.name));
  const allergens = ALLERGENS.map((a) => ({
    name: allergenName(a, langOf(req).locale),
    guests: passes.filter((p) => strings(p.allergens).includes(a)).length,
  })).filter((a) => a.guests > 0);
  return reply(planScreen.parse({ covers: event.covers, seated, dishes: rows, stock, allergens }));
};

const LANGUAGES = ["en", "ar", "ja"];

/** Every pass, the guests without one, and the seats still free for a pass. */
export const adminPasses: Handler = async (req) => {
  const no = only(req, ["manager"]);
  if (no) return no;
  const [passes, users, orders, tables] = await Promise.all([
    findAll(req, "passes"),
    findAll(req, "users", { role: { equals: "guest" } }),
    findAll(req, "orders", { status: { equals: "Open" } }),
    findAll(req, "tables"),
  ]);
  const user = byId(users);
  const table = byId(tables);
  const open = passes.filter((p) => p.status !== "Expired");
  const holding = new Set(open.map((p) => idOf(p.guest)));
  const taken = new Set(open.map(seatOf));
  const rank = (p: Row) => (p.status === "Expired" ? 1 : 0);
  return reply(
    passesScreen.parse({
      passes: passes
        .toSorted(
          (a, b) => rank(a) - rank(b) || scalar(a.title).localeCompare(scalar(b.title), undefined, { numeric: true }),
        )
        .map((p) => ({
          id: scalar(p.id),
          title: scalar(p.title),
          guest: scalar(user.get(idOf(p.guest) ?? "")?.name),
          language: option(req, "language", scalar(p.language)),
          status: scalar(p.status),
          statusName: option(req, "pass", scalar(p.status)),
          allergens: names(req, strings(p.allergens)),
          version: Number(p.version) || 0,
        })),
      guests: users.filter((u) => !holding.has(scalar(u.id))).map((u) => ({ id: scalar(u.id), name: scalar(u.name) })),
      seats: orders.flatMap((o) =>
        Array.from({ length: Number(o.guests) || 0 }, (_, i) => `${scalar(o.id)}:${i + 1}`)
          .filter((s) => !taken.has(s))
          .map((id) => ({
            id,
            name: m.passes_seat({ table: scalar(table.get(idOf(o.table) ?? "")?.name), seat: id.split(":")[1]! }),
          })),
      ),
      languages: LANGUAGES.map((id) => ({ id, name: option(req, "language", id) })),
    }),
  );
};
