import { idOf } from "saastemlycrm-design-system/payload";

export interface Ingredient {
  name: string;
  allergens: string[];
  traces: string[];
}

export interface Swap {
  from: string;
  to: string;
}

export interface Recipe {
  ingredients: string[];
  swaps: Swap[];
}

export interface Verdict {
  result: "clear" | "change" | "conflict";
  swaps: Swap[];
  blocked: string[];
  traces: string[];
}

export type Pantry = ReadonlyMap<string, Ingredient>;

type Row = Record<string, unknown>;

export const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

export const pantryOf = (rows: Row[]): Pantry =>
  new Map(
    rows.map((r) => [
      idOf(r.id) ?? "",
      {
        name: typeof r.name === "string" ? r.name : "",
        allergens: strings(r.allergens),
        traces: strings(r.traces),
      },
    ]),
  );

export const swapsOf = (v: unknown): Swap[] =>
  (Array.isArray(v) ? (v as Row[]) : []).flatMap((s) => {
    const from = idOf(s.from);
    const to = idOf(s.to);
    return from && to ? [{ from, to }] : [];
  });

export const recipeOf = (dish: Row): Recipe => ({
  ingredients: (Array.isArray(dish.ingredients) ? dish.ingredients : []).map((i) => idOf(i) ?? ""),
  swaps: swapsOf(dish.swaps),
});

export const plateOf = (recipe: Recipe, swaps: Swap[]): string[] =>
  recipe.ingredients.map((i) => swaps.find((s) => s.from === i)?.to ?? i);

const UNKNOWN = "unknown";

const shared = (list: string[], avoid: readonly string[]) => list.filter((a) => avoid.includes(a));

export const conflictsOf = (plate: string[], pantry: Pantry, avoid: readonly string[]): string[] => {
  if (!avoid.length) return [];
  if (!plate.length) return [UNKNOWN];
  return [
    ...new Set(
      plate.flatMap((i) => {
        const known = pantry.get(i);
        return known ? shared(known.allergens, avoid) : [UNKNOWN];
      }),
    ),
  ];
};

const tracesOf = (plate: string[], pantry: Pantry, avoid: readonly string[]) => [
  ...new Set(plate.flatMap((i) => shared(pantry.get(i)?.traces ?? [], avoid))),
];

export function judge(recipe: Recipe, pantry: Pantry, avoid: readonly string[]): Verdict {
  const bad = (i: string) => conflictsOf([i], pantry, avoid).length > 0;
  const swaps = recipe.ingredients.filter(bad).flatMap((i) => {
    const found = recipe.swaps.find((s) => s.from === i && !bad(s.to));
    return found ? [found] : [];
  });
  const plate = plateOf(recipe, swaps);
  const blocked = conflictsOf(plate, pantry, avoid);
  return {
    result: blocked.length ? "conflict" : swaps.length ? "change" : "clear",
    swaps: blocked.length ? [] : swaps,
    blocked,
    traces: tracesOf(plate, pantry, avoid),
  };
}
