import { IS_MOCK, NotConnectedError } from "saastemlycrm-design-system/env";
import { ALLERGENS, allergenName, type Allergen } from "./allergens.ts";

const MORE: Partial<Record<Allergen, string[]>> = {
  gluten: ["wheat", "bread", "小麦"],
  crustaceans: ["shellfish", "prawn", "shrimp", "crab", "エビ", "カニ"],
  eggs: ["egg", "卵"],
  fish: ["魚"],
  peanuts: ["peanut", "ピーナッツ", "落花生"],
  milk: ["dairy", "cheese", "牛乳"],
  "tree-nuts": ["nut", "almond", "pistachio", "アーモンド", "ナッツ"],
  molluscs: ["shellfish", "octopus", "squid"],
};

export function readWordsFor(words: string): Allergen[] {
  if (IS_MOCK) {
    const said = words.toLowerCase();
    return ALLERGENS.filter((a) =>
      [allergenName(a, "en"), allergenName(a, "ar"), ...(MORE[a] ?? [])].some((w) => said.includes(w.toLowerCase())),
    );
  } else {
    throw new NotConnectedError("Pass reader: a model maps the guest's words to the fixed allergen list");
  }
}
