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
