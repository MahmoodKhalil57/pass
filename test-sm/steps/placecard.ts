import { Then, When, type BusinessWorld } from "test-runner/steps";
import { expect } from "vite-plus/test";
import { dishOf, isCourse, mealOf, countsOf, pantryOf } from "../../transformers/catering.ts";

type Row = Record<string, unknown>;

async function all(world: BusinessWorld, collection: string, where: Row = {}): Promise<Row[]> {
  const found = (await world.backend.engine.find({
    collection,
    where,
    pagination: false,
    depth: 0,
    locale: "en",
  } as never)) as { docs: Row[] };
  return found.docs;
}

async function one(world: BusinessWorld, collection: string, name: string): Promise<Row> {
  const found = await all(world, collection, { name: { equals: name } });
  if (found.length !== 1) throw new Error(`Expected one of ${collection} called "${name}", found ${found.length}.`);
  return found[0]!;
}

const id = async (world: BusinessWorld, collection: string, name: string) =>
  String((await one(world, collection, name)).id);

const list = (text: string) =>
  text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

const menu = async (world: BusinessWorld) => ({
  dishes: (await all(world, "dishes")).map(dishOf),
  pantry: pantryOf(await all(world, "ingredients")),
});

When("I answer {string}", (world: BusinessWorld, answer: string) => world.send("POST", "/act/rsvp", { answer }));

When("I choose the {string}", async (world: BusinessWorld, dish: string) =>
  world.send("POST", "/act/meal", { dish: await id(world, "dishes", dish) }),
);

When("I tell the caterer I can't eat {string}", (world: BusinessWorld, allergens: string) =>
  world.send("POST", "/act/requirements", { allergens: list(allergens), diets: [], consent: true }),
);

When("I tell the caterer I eat {string}", (world: BusinessWorld, diets: string) =>
  world.send("POST", "/act/requirements", { allergens: [], diets: list(diets), consent: true }),
);

When("I tell the caterer I can't eat {string} without consent", (world: BusinessWorld, allergens: string) =>
  world.send("POST", "/act/requirements", { allergens: list(allergens), diets: [], consent: false }),
);

When("I {word} the event", (world: BusinessWorld, step: string) => world.send("POST", `/act/event/${step}`));

When("I remind the guests who haven't replied", (world: BusinessWorld) => world.send("POST", "/act/remind"));

When("I seat {string}", async (world: BusinessWorld, guest: string) =>
  world.send("POST", `/act/seat/${await id(world, "guests", guest)}`),
);

When("I check in {string}", async (world: BusinessWorld, guest: string) =>
  world.send("POST", `/act/check-in/${await id(world, "guests", guest)}`),
);

When("I serve the {word} to {string}", async (world: BusinessWorld, course: string, guest: string) =>
  world.send("POST", `/act/serve/${await id(world, "guests", guest)}`, { course }),
);

When("I {word} the late change {string}", async (world: BusinessWorld, answer: string, title: string) => {
  const [change] = await all(world, "changes", { title: { equals: title } });
  if (!change) throw new Error(`There is no late change "${title}".`);
  return world.send("POST", `/act/change/${String(change.id)}/${answer}`);
});

Then("it works", (world: BusinessWorld) => {
  expect(world.reply?.status, world.message()).toBeLessThan(300);
});

Then(
  "{string} gets {string} for the {word}",
  async (world: BusinessWorld, guest: string, wanted: string, course: string) => {
    if (!isCourse(course)) throw new Error(`"${course}" isn't a course.`);
    const { dishes, pantry } = await menu(world);
    const meal = mealOf(await one(world, "guests", guest), course, dishes, pantry);
    const shown =
      meal.kind === "open" ? "no choice yet" : meal.kind === "unplanned" ? "no special meal planned" : meal.dish!.name;
    expect(shown).toBe(wanted);
    if (meal.kind === "special") expect(meal.dish?.kind).toBe("Special");
  },
);

Then("the caterer cooks {int} {string}", async (world: BusinessWorld, plates: number, dish: string) => {
  const { dishes, pantry } = await menu(world);
  const counts = countsOf(await all(world, "guests"), dishes, pantry);
  expect(counts.plates.get(await id(world, "dishes", dish)) ?? 0).toBe(plates);
});

Then("{int} guests have no {word} yet", async (world: BusinessWorld, open: number, course: string) => {
  if (!isCourse(course)) throw new Error(`"${course}" isn't a course.`);
  const { dishes, pantry } = await menu(world);
  expect(countsOf(await all(world, "guests"), dishes, pantry).open.get(course) ?? 0).toBe(open);
});

Then("there is a late change {string}", async (world: BusinessWorld, title: string) => {
  expect((await all(world, "changes", { title: { equals: title } })).length).toBe(1);
});

Then("there is no late change", async (world: BusinessWorld) => {
  expect(await all(world, "changes")).toEqual([]);
});
