import { optionKey, t } from "../lib/i18n.ts";

export const ALLERGENS = [
  "gluten",
  "crustaceans",
  "eggs",
  "fish",
  "peanuts",
  "soy",
  "milk",
  "tree-nuts",
  "celery",
  "mustard",
  "sesame",
  "sulphites",
  "lupin",
  "molluscs",
] as const;

export type Allergen = (typeof ALLERGENS)[number];

export const isAllergen = (v: unknown): v is Allergen => ALLERGENS.includes(v as Allergen);

export const allergenName = (a: string, locale: unknown): string => {
  if (!isAllergen(a)) return a;
  const text = t(optionKey("allergen", a));
  return locale === "ar" ? text.ar : text.en;
};

const JAPANESE: Record<Allergen, string> = {
  gluten: "グルテン",
  crustaceans: "甲殻類",
  eggs: "卵",
  fish: "魚",
  peanuts: "ピーナッツ",
  soy: "大豆",
  milk: "乳",
  "tree-nuts": "木の実（ナッツ）",
  celery: "セロリ",
  mustard: "マスタード",
  sesame: "ごま",
  sulphites: "亜硫酸塩",
  lupin: "ルピナス",
  molluscs: "貝・軟体動物",
};

export const japaneseName = (a: string): string => (isAllergen(a) ? JAPANESE[a] : a);
