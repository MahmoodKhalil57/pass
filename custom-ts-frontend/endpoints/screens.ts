import type { At } from "saastemlycrm-design-system/contracts";
import { findAll, refuse, reply, type ViewEndpoint, type ViewRequest } from "saastemlycrm-design-system/payload";
import { m } from "#i18n/messages.js";
import { idOf, NOW, roleOf, scalar } from "../../lib/collections.ts";
import { optionKey, t } from "../../lib/i18n.ts";
import { langOf } from "../../lib/lang.ts";
import { ALLERGENS, allergenName } from "../../transformers/allergens.ts";
import { proofIn } from "../../transformers/proof.ts";
import {
  conflictsOf,
  judge,
  pantryOf,
  plateOf,
  recipeOf,
  strings,
  swapsOf,
  type Pantry,
  type Swap,
} from "../../transformers/recipe.ts";
import { guestScreen, serviceScreen, type EventInfo, type Line } from "../../validators/screens.ts";

type Handler = At<ViewEndpoint, ["handler"]>;
type Row = Record<string, unknown>;

export const statusName = (req: ViewRequest, s: string) => t(optionKey("line", s))[langOf(req).locale];
export const names = (req: ViewRequest, list: string[]) => list.map((a) => allergenName(a, langOf(req).locale));
const namedSwaps = (swaps: Swap[], pantry: Pantry) =>
  swaps.map((s) => ({ from: pantry.get(s.from)?.name ?? s.from, to: pantry.get(s.to)?.name ?? s.to }));
export const COURSES = ["Starter", "Main", "Dessert"];
const inOrder = (dishes: Map<string, Row>) => (a: Row, b: Row) => {
  const course = (x: Row) => COURSES.indexOf(scalar(dishes.get(idOf(x.dish) ?? "")?.course));
  return course(a) - course(b) || Number(a.seat) - Number(b.seat);
};
export const byId = (rows: Row[]) => new Map(rows.map((r) => [scalar(r.id), r]));

const checkedNow = (line: Row, pass: Row | undefined) =>
  !!pass &&
  pass.status === "Confirmed" &&
  !!idOf(line.checkedBy) &&
  idOf(line.checkedBy) !== idOf(line.cook) &&
  line.checkedVersion === pass.version;

export const eventOf = async (req: ViewRequest): Promise<EventInfo> => {
  const e = (await req.payload.findGlobal({ slug: "event", depth: 0 } as never)) as unknown as Row;
  return {
    name: scalar(e.name),
    startsAt: scalar(e.startsAt),
    venue: scalar(e.venue),
    welcome: scalar(e.welcome),
    notice: scalar(e.notice),
    covers: Number(e.covers) || 0,
  };
};

export const guestView: Handler = async (req) => {
  const l = langOf(req);
  if (!req.user) return refuse(m.err_sign_in({}, l), 401);
  if (roleOf(req) !== "guest") return refuse(m.err_not_yours({}, l));
  const [passes, dishes, ingredients, lines, event] = await Promise.all([
    findAll(req, "passes", { status: { not_equals: "Expired" } }),
    findAll(req, "dishes"),
    findAll(req, "ingredients"),
    findAll(req, "order-lines"),
    eventOf(req),
  ]);
  const [pass] = passes;
  const pantry = pantryOf(ingredients);
  const dish = byId(dishes);
  const avoid = strings(pass?.allergens);
  const known = pass?.status === "Confirmed";
  const named = (list: string[]) => list.map((id) => ({ id, name: allergenName(id, l.locale) }));
  return reply(
    guestScreen.parse({
      event,
      pass: pass
        ? {
            title: scalar(pass.title),
            seat: pass.seat,
            status: pass.status,
            words: scalar(pass.words),
            suggested: named(strings(pass.suggested)),
            allergens: named(avoid),
            options: named([...ALLERGENS]),
          }
        : null,
      menu: dishes.map((d) => {
        const v = judge(recipeOf(d), pantry, avoid);
        return {
          id: scalar(d.id),
          name: scalar(d.name),
          course: scalar(d.course),
          courseName: t(optionKey("course", scalar(d.course)))[l.locale],
          available: d.available !== false,
          result: known ? v.result : "unknown",
          swaps: known ? namedSwaps(v.swaps, pantry) : [],
          blocked: known ? names(req, v.blocked) : [],
          traces: known ? names(req, v.traces) : [],
        };
      }),
      dishes: lines
        .filter((x) => x.status !== "Void")
        .toSorted(inOrder(dish))
        .map((x) => ({
          id: scalar(x.id),
          name: scalar(dish.get(idOf(x.dish) ?? "")?.name),
          status: scalar(x.status),
          statusName: statusName(req, scalar(x.status)),
          checked: avoid.length > 0 && checkedNow(x, pass),
          proof: proofIn(scalar(pass?.language), {
            swaps: namedSwaps(swapsOf(x.swaps), pantry),
            cook: scalar(x.cookName),
            checker: checkedNow(x, pass) ? scalar(x.checkedName) : "",
            time: scalar(x.checkedAt).slice(11, 16),
            allergens: avoid,
          }),
        })),
    }),
  );
};

async function service(req: ViewRequest, keep: (status: string) => boolean): Promise<Response> {
  const l = langOf(req);
  if (!req.user) return refuse(m.err_sign_in({}, l), 401);
  if (roleOf(req) === "guest") return refuse(m.err_not_yours({}, l));
  const [orders, tables, lines, passes, dishes, ingredients] = await Promise.all([
    findAll(req, "orders", { status: { equals: "Open" } }),
    findAll(req, "tables"),
    findAll(req, "order-lines"),
    findAll(req, "passes", { status: { not_equals: "Expired" } }),
    findAll(req, "dishes"),
    findAll(req, "ingredients"),
  ]);
  const pantry = pantryOf(ingredients);
  const table = byId(tables);
  const dish = byId(dishes);
  const lineOf = (x: Row): Line => {
    const d = dish.get(idOf(x.dish) ?? "") ?? {};
    const pass = passes.find((p) => idOf(p.order) === idOf(x.order) && p.seat === x.seat);
    const avoid = strings(pass?.allergens);
    const recipe = recipeOf(d);
    const waiting = x.status === "Draft" || x.status === "Held";
    const verdict = judge(recipe, pantry, avoid);
    const swaps = waiting ? verdict.swaps : swapsOf(x.swaps);
    const checked = checkedNow(x, pass);
    return {
      id: scalar(x.id),
      dish: scalar(d.name),
      seat: Number(x.seat),
      status: scalar(x.status),
      statusName: statusName(req, scalar(x.status)),
      dueAt: scalar(x.dueAt) || undefined,
      cook: scalar(x.cookName),
      checker: checked ? scalar(x.checkedName) : "",
      checked,
      stale: !!idOf(x.checkedBy) && !checked,
      conflict: conflictsOf(plateOf(recipe, swaps), pantry, avoid).length > 0,
      swaps: namedSwaps(swaps, pantry),
      traces: names(req, verdict.traces),
      pass: pass
        ? { confirmed: pass.status === "Confirmed", version: Number(pass.version) || 0, allergens: names(req, avoid) }
        : null,
    };
  };
  return reply(
    serviceScreen.parse({
      now: NOW.toISOString(),
      orders: orders
        .map((o) => ({
          id: scalar(o.id),
          table: scalar(table.get(idOf(o.table) ?? "")?.name),
          lines: lines
            .filter((x) => idOf(x.order) === o.id && keep(scalar(x.status)))
            .toSorted(inOrder(dish))
            .map(lineOf),
        }))
        .filter((o) => o.lines.length)
        .toSorted((a, b) => a.table.localeCompare(b.table, undefined, { numeric: true })),
    }),
  );
}

export const floorView: Handler = (req) => service(req, (s) => s !== "Void");

export const kitchenView: Handler = (req) => service(req, (s) => ["Fired", "Cooking", "Ready", "Returned"].includes(s));
