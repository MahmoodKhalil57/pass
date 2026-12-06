import { idOf } from "saastemlycrm-design-system/payload";

type Row = Record<string, unknown>;

export const COURSES = ["Starter", "Main", "Dessert"] as const;
export type Course = (typeof COURSES)[number];
export const FIELD: Record<Course, "starter" | "main" | "dessert"> = {
  Starter: "starter",
  Main: "main",
  Dessert: "dessert",
};
export const isCourse = (v: unknown): v is Course => COURSES.includes(v as Course);

export const DIETS = ["vegetarian", "vegan", "halal", "kosher"] as const;
export const isDiet = (v: unknown): v is (typeof DIETS)[number] => DIETS.includes(v as (typeof DIETS)[number]);

export const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

const text = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");

export interface Ingredient {
  id: string;
  name: string;
  allergens: string[];
  unit: string;
  perPortion: number;
  onHand: number;
}

export interface Dish {
  id: string;
  name: string;
  course: Course;
  kind: "Option" | "Special";
  ingredients: string[];
  diets: string[];
  photo: string;
}

export type Pantry = ReadonlyMap<string, Ingredient>;

export const pantryOf = (rows: Row[]): Pantry =>
  new Map(
    rows.map((r) => [
      text(r.id),
      {
        id: text(r.id),
        name: text(r.name),
        allergens: strings(r.allergens),
        unit: text(r.unit) || "g",
        perPortion: Number(r.perPortion) || 0,
        onHand: Number(r.onHand) || 0,
      },
    ]),
  );

export const dishOf = (r: Row): Dish => ({
  id: text(r.id),
  name: text(r.name),
  course: isCourse(r.course) ? r.course : "Main",
  kind: r.kind === "Special" ? "Special" : "Option",
  ingredients: (Array.isArray(r.ingredients) ? r.ingredients : []).map((i) => idOf(i) ?? ""),
  diets: strings(r.diets),
  photo: text(r.photo),
});

/** A dish's allergens are those of its ingredients. */
export const allergensOf = (dish: Dish, pantry: Pantry): string[] => [
  ...new Set(dish.ingredients.flatMap((i) => pantry.get(i)?.allergens ?? [])),
];

export interface Needs {
  allergens: string[];
  diets: string[];
}

/** Requirements count only once the guest agreed to share them. */
export const needsOf = (guest: Row): Needs =>
  guest.consent === true
    ? { allergens: strings(guest.allergens), diets: strings(guest.diets) }
    : { allergens: [], diets: [] };

export const hasNeeds = (n: Needs) => n.allergens.length > 0 || n.diets.length > 0;

export interface Verdict {
  suits: boolean;
  contains: string[];
  missing: string[];
}

/** A dish suits a guest when it has none of their allergens and suits every diet they follow. */
export const verdictOf = (dish: Dish, pantry: Pantry, needs: Needs): Verdict => {
  const contains = allergensOf(dish, pantry).filter((a) => needs.allergens.includes(a));
  const missing = needs.diets.filter((d) => !dish.diets.includes(d));
  return { suits: !contains.length && !missing.length, contains, missing };
};

export type MealKind = "choice" | "special" | "unplanned" | "open";

export interface Meal {
  course: Course;
  kind: MealKind;
  dish?: Dish;
}

/**
 * What a guest eats for a course: the option they chose if it suits them; a special meal when no
 * option suits them ("unplanned" when no special suits either); otherwise "open" until they choose.
 */
export const mealOf = (guest: Row, course: Course, dishes: Dish[], pantry: Pantry): Meal => {
  const needs = needsOf(guest);
  const suits = (d: Dish) => verdictOf(d, pantry, needs).suits;
  const ofCourse = dishes.filter((d) => d.course === course);
  const chosen = ofCourse.find((d) => d.kind === "Option" && d.id === idOf(guest[FIELD[course]]));
  if (chosen && suits(chosen)) return { course, kind: "choice", dish: chosen };
  if (!ofCourse.some((d) => d.kind === "Option" && suits(d))) {
    const special = ofCourse.find((d) => d.kind === "Special" && suits(d));
    return special ? { course, kind: "special", dish: special } : { course, kind: "unplanned" };
  }
  return { course, kind: "open" };
};

export const mealsOf = (guest: Row, dishes: Dish[], pantry: Pantry): Meal[] =>
  COURSES.map((c) => mealOf(guest, c, dishes, pantry));

/** Plates per dish for the guests who are coming. */
export const countsOf = (guests: Row[], dishes: Dish[], pantry: Pantry) => {
  const plates = new Map<string, number>();
  const open = new Map<Course, number>();
  for (const g of guests.filter((x) => x.rsvp === "Attending"))
    for (const meal of mealsOf(g, dishes, pantry)) {
      if (meal.dish) plates.set(meal.dish.id, (plates.get(meal.dish.id) ?? 0) + 1);
      else open.set(meal.course, (open.get(meal.course) ?? 0) + 1);
    }
  return { plates, open };
};

/** What the kitchen needs of each ingredient for these plates, against what it has. */
export const shoppingOf = (plates: ReadonlyMap<string, number>, dishes: Dish[], pantry: Pantry) => {
  const need = new Map<string, number>();
  for (const d of dishes)
    for (const i of d.ingredients)
      need.set(i, (need.get(i) ?? 0) + (plates.get(d.id) ?? 0) * (pantry.get(i)?.perPortion ?? 0));
  return [...pantry.values()]
    .map((i) => ({ ingredient: i, need: need.get(i.id) ?? 0, buy: Math.max(0, (need.get(i.id) ?? 0) - i.onHand) }))
    .filter((x) => x.need > 0);
};
