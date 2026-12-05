import { Given, Then, When, type BusinessWorld } from "test-runner/steps";
import { expect } from "vite-plus/test";

type Row = Record<string, unknown>;

const SEA_BASS = "Table 7, seat 2, Sea bass";

async function one(world: BusinessWorld, collection: string, where: Row): Promise<Row> {
  const found = (await world.backend.engine.find({
    collection,
    where,
    pagination: false,
    depth: 0,
    locale: "en",
  } as never)) as { docs: Row[] };
  if (found.docs.length !== 1) throw new Error(`Expected one of ${collection}, found ${found.docs.length}.`);
  return found.docs[0]!;
}

const line = (world: BusinessWorld, title: string) => one(world, "order-lines", { title: { equals: title } });
const order = (world: BusinessWorld, number: string) => one(world, "orders", { number: { equals: number } });
const pass = (world: BusinessWorld, title: string) => one(world, "passes", { title: { equals: title } });

async function as(world: BusinessWorld, who: string, method: string, path: string, body?: unknown) {
  const reply = await world.backend.send(method, path, { body, as: who } as never);
  if (reply.status >= 400) throw new Error(`${who} ${path}: ${JSON.stringify(reply.body)}`);
}

const list = (text: string) => text.split(",").map((s) => s.trim());

const confirm = (world: BusinessWorld, allergens: string, consent: boolean) =>
  world.send("POST", "/pass/confirm", { allergens: list(allergens), consent });

async function guestCantEat(world: BusinessWorld, allergens: string) {
  const { status } = await pass(world, "Table 7, seat 2");
  if (status === "Confirmed") await as(world, "Guest at table 7", "POST", "/pass/revise");
  await as(world, "Guest at table 7", "POST", "/pass/confirm", { allergens: list(allergens), consent: true });
}

async function fired(world: BusinessWorld, allergens: string) {
  await guestCantEat(world, allergens);
  const { id } = await line(world, SEA_BASS);
  await as(world, "Lina Haddad", "POST", `/lines/${String(id)}/move`, { event: "fire" });
  return String(id);
}

const move = async (world: BusinessWorld, event: string, title: string) =>
  world.send("POST", `/lines/${String((await line(world, title)).id)}/move`, { event });

When("I tell the reader {string}", (world: BusinessWorld, words: string) =>
  world.send("POST", "/pass/read", { words }),
);

When("I confirm my pass for {string}", (world: BusinessWorld, a: string) => confirm(world, a, true));

When("I confirm my pass without consent for {string}", (world: BusinessWorld, a: string) => confirm(world, a, false));

When(
  "I send the status {string} straight to the pass {string}",
  async (world: BusinessWorld, status: string, title: string) =>
    world.send("PATCH", `/passes/${String((await pass(world, title)).id)}`, { status }),
);

When(
  "I send the status {string} straight to the order line {string}",
  async (world: BusinessWorld, status: string, title: string) =>
    world.send("PATCH", `/order-lines/${String((await line(world, title)).id)}`, { status, checkedBy: "yuki" }),
);

When("I fire order {string}", async (world: BusinessWorld, number: string) =>
  world.send("POST", `/lines/fire/${String((await order(world, number)).id)}`),
);

When(
  "I add {string} for seat {int} of order {string}",
  async (world: BusinessWorld, dish: string, seat: number, number: string) =>
    world.send("POST", "/lines/add", { order: (await order(world, number)).id, dish, seat }),
);

When("I {string} {string}", move);

When("I check {string}", async (world: BusinessWorld, title: string) => {
  const { version } = await pass(world, "Table 7, seat 2");
  return world.send("POST", `/lines/${String((await line(world, title)).id)}/check`, { version });
});

Given("the guest at table 7 can't eat {string}", guestCantEat);

Given(
  "{string} for table 7 is fired for a guest who can't eat {string}",
  async (world: BusinessWorld, _: string, allergens: string) => {
    await fired(world, allergens);
  },
);

Given(
  "{string} for table 7 is cooked by {string} for a guest who can't eat {string}",
  async (world: BusinessWorld, _: string, cook: string, allergens: string) => {
    const id = await fired(world, allergens);
    await as(world, cook, "POST", `/lines/${id}/move`, { event: "start" });
  },
);

Given("{string} checks and plates it", async (world: BusinessWorld, who: string) => {
  const { id } = await line(world, SEA_BASS);
  const { version } = await pass(world, "Table 7, seat 2");
  await as(world, who, "POST", `/lines/${String(id)}/check`, { version });
  await as(world, who, "POST", `/lines/${String(id)}/move`, { event: "plate" });
});

When("I void every dish of order {string} and cancel it", async (world: BusinessWorld, number: string) => {
  const { id } = await order(world, number);
  const lines = (await world.backend.engine.find({
    collection: "order-lines",
    where: { order: { equals: id } },
    pagination: false,
    depth: 0,
  } as never)) as { docs: Row[] };
  for (const l of lines.docs) {
    const reply = await world.send("POST", `/lines/${String(l.id)}/move`, { event: "void" });
    expect(reply.status, world.message()).toBeLessThan(400);
  }
  await world.send("PATCH", `/orders/${String(id)}`, { status: "Cancelled" });
});

Then("it works", (world: BusinessWorld) => {
  expect(world.reply?.status, world.message()).toBeLessThan(300);
});

Then("it is refused", (world: BusinessWorld) => {
  expect([400, 401, 403], world.message()).toContain(world.reply?.status);
});

Then(
  "the order line {string} swaps {string} for {string}",
  async (world: BusinessWorld, title: string, from: string, to: string) => {
    expect((await line(world, title)).swaps).toEqual([{ from, to }]);
  },
);

Then("my dish {string} shows {string}", async (world: BusinessWorld, dish: string, text: string) => {
  const reply = await world.send("GET", "/guest");
  const screen = reply.body as { dishes: { name: string; proof: string[] }[] };
  expect(screen.dishes.find((d) => d.name === dish)?.proof).toContain(text);
});

Then("the pass {string} has no allergy text", async (world: BusinessWorld, title: string) => {
  const p = await pass(world, title);
  expect([p.words || "", p.suggested ?? [], p.allergens ?? []]).toEqual(["", [], []]);
});

const titles = async (world: BusinessWorld, path: string) =>
  ((await world.send("GET", path)).body as { docs: { title: string }[] }).docs.map((d) => d.title);

Then("I can read only the passes {string}", async (world: BusinessWorld, title: string) => {
  expect(await titles(world, "/passes")).toEqual([title]);
});

Then("I can read only the order lines {string}", async (world: BusinessWorld, title: string) => {
  expect(await titles(world, "/order-lines")).toEqual([title]);
});

Then("I can't read the words on {string}", async (world: BusinessWorld, title: string) => {
  const { id } = await pass(world, title);
  const reply = await world.send("GET", `/passes/${String(id)}`);
  expect(reply.status).toBe(200);
  expect(reply.body as Row).not.toHaveProperty("words");
  expect(reply.body as Row).not.toHaveProperty("suggested");
});
