import { helper } from "saastemlycrm-design-system/contracts";

type Catalog = Record<string, string>;

const files = import.meta.glob<Catalog>("../messages/config/**/*.json", { eager: true, import: "default" });

const merged = (locale: string): Catalog =>
  Object.assign(
    {},
    ...Object.entries(files)
      .filter(([file]) => file.endsWith(`/${locale}.json`))
      .map(([, c]) => c),
  );

const en = merged("en");
const ar = merged("ar");

type Params = Record<string, string | number | null | undefined>;

const fill = (text: string, params: Params): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) => (name in params ? String(params[name] ?? "") : all));

export const t = helper((key: string, params: Params = {}): { en: string; ar: string } => {
  const text = en[key];
  if (text === undefined) throw new Error(`messages/config has no text called "${key}".`);
  return { en: fill(text, params), ar: fill(ar[key] ?? text, params) };
});

const slugOf = (s: string) =>
  s
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

export const optionKey = (group: string, value: string): string => `option_${group}_${slugOf(value)}`;

export const arabicOf = helper((group: string, values: readonly string[]): Record<string, string> =>
  Object.fromEntries(values.map((v) => [v, t(optionKey(group, v)).ar])),
);

const split = (s: string) =>
  s
    .split(/[,،]/)
    .map((w) => w.trim())
    .filter(Boolean);

export const wordsOf = helper((key: string): string[] => {
  const { en, ar } = t(key);
  return [...split(en), ...(ar === en ? [] : split(ar))];
});

export const tEach = helper(
  (key: string, params: Record<string, { en: string; ar: string }>): { en: string; ar: string } => {
    const side = (l: "en" | "ar") => Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v[l]]));
    return { en: t(key, side("en")).en, ar: t(key, side("ar")).ar };
  },
);

export const englishOptions = helper((group: string, values: readonly string[]) =>
  values.map((value) => ({ value, label: t(optionKey(group, value)).en })),
);

export const around = helper((before: string, key: string, after = ""): { en: string; ar: string } => {
  const text = t(key);
  return { en: `${before}${text.en}${after}`, ar: `${before}${text.ar}${after}` };
});
