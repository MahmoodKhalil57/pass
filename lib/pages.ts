import { collectionPage, documentPage, globalPage, helper, type PageView } from "saastemlycrm-design-system/contracts";

interface Listed {
  slug: string;
  admin?: { hidden?: unknown; [key: string]: unknown };
  [key: string]: unknown;
}

export const pages = helper(function pages(
  collections: Listed[],
  globals: Listed[],
  lists: Record<string, Parameters<typeof collectionPage>[1]> = {},
): Record<string, PageView> {
  return Object.fromEntries([
    ...collections
      .filter((c) => c.admin?.hidden !== true)
      .map((c) => [`list:${c.slug}`, collectionPage(c.slug, lists[c.slug] ?? {})]),
    ...collections.map((c) => [`doc:${c.slug}`, documentPage(c.slug)]),
    ...globals.map((g) => [`global:${g.slug}`, globalPage(g.slug)]),
  ]);
});

export const withPages = helper(function withPages(
  base: Record<string, PageView>,
  collections: Listed[][],
  globals: Listed[][],
): Record<string, PageView> {
  return { ...base, ...pages(collections.flat(), globals.flat()) };
});
