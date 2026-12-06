import type { At } from "saastemlycrm-design-system/contracts";
import { refuse, reply, type ViewEndpoint, type ViewRequest } from "saastemlycrm-design-system/payload";
import { m } from "#i18n/messages.js";
import { idOf, NOW, roleOf, scalar } from "../../lib/collections.ts";
import { optionKey, t } from "../../lib/i18n.ts";
import { langOf } from "../../lib/lang.ts";
import { ALLERGENS, allergenName } from "../../transformers/allergens.ts";
import {
  allergensOf,
  COURSES,
  countsOf,
  DIETS,
  dishOf,
  FIELD,
  mealsOf,
  needsOf,
  pantryOf,
  shoppingOf,
  strings,
  verdictOf,
  type Dish,
  type Meal,
  type Pantry,
} from "../../transformers/catering.ts";
import { meScreen, planScreen, type EventInfo, type GuestRow } from "../../validators/screens.ts";

type Handler = At<ViewEndpoint, ["handler"]>;
type Row = Record<string, unknown>;

const optionName = (req: ViewRequest, group: string, value: string) =>
  value ? t(optionKey(group, value))[langOf(req).locale] : "";
const allergen = (req: ViewRequest, a: string) => allergenName(a, langOf(req).locale);
const diet = (req: ViewRequest, d: string) => optionName(req, "diet", d);
/** Every record of a collection, in the reader's language. */
const findAll = async (req: ViewRequest, collection: string) =>
  (
    (await req.payload.find({
      collection,
      pagination: false,
      depth: 0,
      locale: langOf(req).locale,
    } as never)) as unknown as { docs: Record<string, unknown>[] }
  ).docs;

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, undefined, { numeric: true });

const eventOf = (req: ViewRequest, e: Row | undefined): EventInfo => ({
  name: scalar(e?.name),
  startsAt: scalar(e?.startsAt),
  venue: scalar(e?.venue),
  welcome: scalar(e?.welcome),
  rsvpBy: scalar(e?.rsvpBy),
  finalCountBy: scalar(e?.finalCountBy),
  status: scalar(e?.status),
  statusName: optionName(req, "event", scalar(e?.status)),
});

const mealView = (req: ViewRequest, meal: Meal) => ({
  course: meal.course,
  courseName: optionName(req, "course", meal.course),
  kind: meal.kind,
  name: meal.dish?.name ?? "",
});

const placeOf = (g: Row, tables: Map<string, Row>) =>
  g.table && g.seat ? m.place({ table: scalar(tables.get(idOf(g.table) ?? "")?.name), seat: Number(g.seat) }) : "";

async function load(req: ViewRequest) {
  const [events, dishes, ingredients, guests] = await Promise.all([
    findAll(req, "events"),
    findAll(req, "dishes"),
    findAll(req, "ingredients"),
    findAll(req, "guests"),
  ]);
  return {
    event: events[0],
    dishes: dishes.map(dishOf),
    pantry: pantryOf(ingredients),
    guests,
  };
}

const named = (req: ViewRequest, ids: string[], name: (r: ViewRequest, id: string) => string) =>
  ids.map((id) => ({ id, name: name(req, id) }));

/** The signed-in guest's invitation, meal and requirements. */
export const meView: Handler = async (req) => {
  const l = langOf(req);
  if (!req.user) return refuse(m.err_sign_in({}, l), 401);
  if (roleOf(req) !== "guest") return refuse(m.err_not_yours({}, l));
  const [{ event, dishes, pantry, guests }, tables] = await Promise.all([load(req), findAll(req, "tables")]);
  const guest = guests[0];
  const table = new Map(tables.map((x) => [scalar(x.id), x]));
  const needs = guest ? needsOf(guest) : { allergens: [], diets: [] };
  return reply(
    meScreen.parse({
      event: eventOf(req, event),
      guest: guest
        ? {
            name: scalar(guest.name),
            rsvp: scalar(guest.rsvp),
            rsvpName: optionName(req, "rsvp", scalar(guest.rsvp)),
            place: placeOf(guest, table),
            allergens: named(req, strings(guest.allergens), allergen),
            diets: named(req, strings(guest.diets), diet),
            note: scalar(guest.note),
            consent: guest.consent === true,
            served: strings(guest.served),
            meals: mealsOf(guest, dishes, pantry).map((x) => mealView(req, x)),
          }
        : null,
      courses: COURSES.map((course) => ({
        course,
        courseName: optionName(req, "course", course),
        options: dishes
          .filter((d) => d.course === course && d.kind === "Option")
          .map((d) => {
            const v = verdictOf(d, pantry, needs);
            return {
              id: d.id,
              name: d.name,
              photo: d.photo,
              suits: v.suits,
              contains: v.contains.map((a) => allergen(req, a)),
              missing: v.missing.map((x) => diet(req, x)),
              chosen: !!guest && idOf(guest[FIELD[course]]) === d.id,
            };
          }),
      })),
      allergenOptions: named(req, [...ALLERGENS], allergen),
      dietOptions: named(req, [...DIETS], diet),
    }),
  );
};

const rowOf = (req: ViewRequest, g: Row, tables: Map<string, Row>, dishes: Dish[], pantry: Pantry): GuestRow => {
  const needs = needsOf(g);
  return {
    id: scalar(g.id),
    name: scalar(g.name),
    rsvp: scalar(g.rsvp),
    rsvpName: optionName(req, "rsvp", scalar(g.rsvp)),
    place: placeOf(g, tables),
    seated: !!(g.table && g.seat),
    seat: Number(g.seat) || 0,
    arrival: scalar(g.arrival),
    needs: [...needs.allergens.map((a) => allergen(req, a)), ...needs.diets.map((d) => diet(req, d))],
    note: g.consent === true ? scalar(g.note) : "",
    remindedAt: scalar(g.remindedAt),
    served: strings(g.served),
    meals: g.rsvp === "Attending" ? mealsOf(g, dishes, pantry).map((x) => mealView(req, x)) : [],
  };
};

/** Everything staff work from: guests, seating, counts, the allergen matrix, shopping and late changes. */
export const eventView: Handler = async (req) => {
  const l = langOf(req);
  if (!req.user) return refuse(m.err_sign_in({}, l), 401);
  if (roleOf(req) === "guest") return refuse(m.err_not_yours({}, l));
  const [{ event, dishes, pantry, guests }, tables, changes] = await Promise.all([
    load(req),
    findAll(req, "tables"),
    roleOf(req) === "captain" ? Promise.resolve([]) : findAll(req, "changes"),
  ]);
  const table = new Map(tables.map((x) => [scalar(x.id), x]));
  const rows = guests.map((g) => rowOf(req, g, table, dishes, pantry)).toSorted(byName);
  const { plates, open } = countsOf(guests, dishes, pantry);
  return reply(
    planScreen.parse({
      now: NOW.toISOString(),
      event: eventOf(req, event),
      guests: rows,
      tables: tables
        .map((tb) => ({
          id: scalar(tb.id),
          name: scalar(tb.name),
          seats: Number(tb.seats) || 0,
          guests: guests
            .filter((g) => idOf(g.table) === tb.id && g.rsvp === "Attending")
            .toSorted((a, b) => Number(a.seat) - Number(b.seat))
            .map((g) => rowOf(req, g, table, dishes, pantry)),
        }))
        .toSorted(byName),
      changes: changes
        .map((c) => ({
          id: scalar(c.id),
          title: scalar(c.title),
          summary: scalar(c.summary),
          requestedAt: scalar(c.requestedAt),
          status: scalar(c.status),
          statusName: optionName(req, "change", scalar(c.status)),
        }))
        .toSorted((a, b) => b.requestedAt.localeCompare(a.requestedAt)),
      counts: COURSES.map((course) => ({
        course,
        courseName: optionName(req, "course", course),
        open: open.get(course) ?? 0,
        dishes: dishes
          .filter((d) => d.course === course)
          .map((d) => ({ name: d.name, kind: d.kind, plates: plates.get(d.id) ?? 0 }))
          .filter((d) => d.kind === "Option" || d.plates > 0),
      })),
      matrix: {
        allergens: ALLERGENS.map((a) => allergen(req, a)),
        dishes: dishes
          .toSorted((a, b) => COURSES.indexOf(a.course) - COURSES.indexOf(b.course))
          .map((d) => {
            const has = allergensOf(d, pantry);
            return {
              name: d.name,
              courseName: optionName(req, "course", d.course),
              kind: d.kind,
              contains: ALLERGENS.map((a) => has.includes(a)),
              diets: d.diets.map((x) => diet(req, x)),
            };
          }),
      },
      shopping: shoppingOf(plates, dishes, pantry)
        .map((s) => ({
          name: s.ingredient.name,
          unit: optionName(req, "unit", s.ingredient.unit),
          need: s.need,
          onHand: s.ingredient.onHand,
          buy: s.buy,
        }))
        .toSorted((a, b) => b.buy - a.buy || byName(a, b)),
    }),
  );
};
