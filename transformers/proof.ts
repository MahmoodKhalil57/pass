import { m } from "#i18n/messages.js";
import { allergenName, japaneseName } from "./allergens.ts";

export interface Proof {
  swaps: { from: string; to: string }[];
  cook: string;
  checker: string;
  time: string;
  allergens: string[];
}

export function proofIn(language: string, p: Proof): string[] {
  const ja = language === "ja";
  const locale = language === "ar" ? "ar" : "en";
  const l = { locale } as const;
  const list = p.allergens.map((a) => (ja ? japaneseName(a) : allergenName(a, locale))).join(ja ? "、" : ", ");
  const check = () => {
    if (!p.allergens.length) return [];
    if (!p.checker) return [ja ? "まだ確認されていません" : m.proof_wait({}, l)];
    return [
      ja
        ? `確認：${p.checker}（${p.time}）／確認項目：${list}`
        : m.proof_check({ name: p.checker, time: p.time, list }, l),
    ];
  };
  return [
    ...p.swaps.map((s) => (ja ? `変更：${s.from} → ${s.to}` : m.proof_swap(s, l))),
    ...(p.cook ? [ja ? `調理：${p.cook}` : m.proof_cook({ name: p.cook }, l)] : []),
    ...check(),
  ];
}
