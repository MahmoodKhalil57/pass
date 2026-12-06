import type { Endpoint, PayloadRequest } from "payload";
import { findAll, refuse, reply } from "saastemlycrm-design-system/payload";
import type { At } from "saastemlycrm-design-system/contracts";
import { m } from "#i18n/messages.js";
import { idOf, NOW, roleOf, scalar } from "../../lib/collections.ts";
import { langOf } from "../../lib/lang.ts";
import { isAllergen } from "../../transformers/allergens.ts";
import {
  COURSES,
  dishOf,
  FIELD,
  isDiet,
  needsOf,
  pantryOf,
  verdictOf,
  type Needs,
} from "../../transformers/catering.ts";
import { currentEvent, type Row } from "../facts.ts";

type Handler = At<Endpoint, ["handler"]>;

export const bodyOf = async (req: PayloadRequest): Promise<Row> => {
  try {
    return ((await req.json?.()) ?? {}) as Row;
  } catch {
    return {};
  }
};

const LATE = ["Final count locked", "On the night"];

/** The signed-in guest's invitation. */
const mine = async (req: PayloadRequest): Promise<Row | Response> => {
  const l = langOf(req);
  if (!req.user) return refuse(m.err_sign_in({}, l), 401);
  if (roleOf(req) !== "guest") return refuse(m.err_not_yours({}, l));
  const [guest] = await findAll(req, "guests", { user: { equals: req.user.id } });
  return guest ?? refuse(m.err_no_invitation({}, l), 404);
};

const save = (req: PayloadRequest, guest: Row, data: Row) =>
  req.payload.update({ collection: "guests", id: guest.id, data, req } as never);

/** After the final count, every change a guest makes goes to the caterer to accept. */
const noteLate = async (req: PayloadRequest, event: Row | undefined, guest: Row, what: string, summary: string) => {
  if (!LATE.includes(scalar(event?.status))) return false;
  await req.payload.create({
    collection: "changes",
    data: {
      title: `${scalar(guest.name)}: ${what}`,
      guest: guest.id,
      summary,
      requestedAt: NOW.toISOString(),
      status: "Requested",
    },
    req,
  } as never);
  return true;
};

const done = (req: PayloadRequest, late: boolean, message: string) =>
  reply({ message: late ? `${message} ${m.done_late({}, langOf(req))}` : message });

export const answerInvitation: Handler = async (req) => {
  const guest = await mine(req);
  if (guest instanceof Response) return guest;
  const l = langOf(req);
  const answer = scalar((await bodyOf(req)).answer);
  if (answer !== "Attending" && answer !== "Declined") return refuse(m.err_answer({}, l), 400);
  const event = await currentEvent(req);
  if (["On the night", "Closed"].includes(scalar(event?.status))) return refuse(m.err_too_late({}, l), 400);
  if (guest.rsvp === answer) return reply({ message: m.done_rsvp_same({}, l) });
  await save(req, guest, answer === "Declined" ? { rsvp: answer, table: null, seat: null } : { rsvp: answer });
  const late = await noteLate(req, event, guest, m.change_rsvp({}, { locale: "en" }), answer);
  return done(req, late, answer === "Attending" ? m.done_attending({}, l) : m.done_declined({}, l));
};

export const chooseMeal: Handler = async (req) => {
  const guest = await mine(req);
  if (guest instanceof Response) return guest;
  const l = langOf(req);
  if (guest.rsvp !== "Attending") return refuse(m.err_not_attending({}, l), 400);
  const body = await bodyOf(req);
  const [row] = await findAll(req, "dishes", { id: { equals: scalar(body.dish) } });
  if (!row) return refuse(m.err_not_found({}, l), 404);
  const dish = dishOf(row);
  if (dish.kind !== "Option") return refuse(m.err_not_option({}, l), 400);
  const pantry = pantryOf(await findAll(req, "ingredients"));
  if (!verdictOf(dish, pantry, needsOf(guest)).suits) return refuse(m.err_doesnt_suit({}, l), 400);
  await save(req, guest, { [FIELD[dish.course]]: dish.id });
  const late = await noteLate(req, await currentEvent(req), guest, dish.course, dish.name);
  return done(req, late, m.done_chosen({ dish: dish.name }, l));
};

export const tellRequirements: Handler = async (req) => {
  const guest = await mine(req);
  if (guest instanceof Response) return guest;
  const l = langOf(req);
  const body = await bodyOf(req);
  if (body.consent !== true) return refuse(m.err_consent({}, l), 400);
  const allergens = body.allergens ?? [];
  const diets = body.diets ?? [];
  if (!Array.isArray(allergens) || !allergens.every(isAllergen)) return refuse(m.err_unknown_allergen({}, l), 400);
  if (!Array.isArray(diets) || !diets.every(isDiet)) return refuse(m.err_unknown_diet({}, l), 400);
  const note = scalar(body.note).trim().slice(0, 200);
  const needs: Needs = { allergens, diets };
  const [dishes, pantry] = await Promise.all([
    findAll(req, "dishes").then((rows) => rows.map(dishOf)),
    findAll(req, "ingredients").then(pantryOf),
  ]);
  const cleared = Object.fromEntries(
    COURSES.flatMap((c) => {
      const chosen = dishes.find((d) => d.id === idOf(guest[FIELD[c]]));
      return chosen && !verdictOf(chosen, pantry, needs).suits ? [[FIELD[c], null]] : [];
    }),
  );
  await save(req, guest, { allergens, diets, note, consent: true, ...cleared });
  const late = await noteLate(
    req,
    await currentEvent(req),
    guest,
    m.change_requirements({}, { locale: "en" }),
    [...allergens, ...diets, note].filter(Boolean).join(", ") || m.change_none({}, { locale: "en" }),
  );
  const message = Object.keys(cleared).length ? m.done_requirements_cleared({}, l) : m.done_requirements({}, l);
  return done(req, late, message);
};
