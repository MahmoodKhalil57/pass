import {
  collectionPage,
  documentPage,
  globalPage,
  helper,
  widgets,
  type CollectionViewSpec,
  type PageView,
} from "saastemlycrm-design-system/contracts";
import { forRoles } from "../custom-ts-frontend/visibility.ts";

interface Listed {
  slug: string;
  admin?: { hidden?: unknown; [key: string]: unknown };
  [key: string]: unknown;
}

/** Who sees a collection or global in the sidebar, and under which name. */
export interface Placed {
  roles: string[];
  nav: { group: string; label: string };
  path?: string;
  columns?: CollectionViewSpec["columns"];
  sort?: CollectionViewSpec["sort"];
}

const placed = (kind: "collection" | "global", slug: string, p: Placed): PageView => ({
  Component: widgets({
    widgets: [
      {
        [kind]: {
          home: true,
          [kind]: slug,
          ...(p.columns ? { columns: p.columns } : {}),
          ...(p.sort ? { sort: p.sort } : {}),
        },
        size: "full",
        visible: forRoles(...p.roles),
      } as never,
    ],
  }),
  path: p.path ?? `/${kind}s/${slug}`,
  nav: p.nav,
});

/**
 * A page for every collection and global. Those placed get a sidebar entry for their roles;
 * the rest keep their address without a sidebar entry.
 */
export const pages = helper(function pages(
  collections: Listed[],
  globals: Listed[],
  place: Record<string, Placed> = {},
): Record<string, PageView> {
  const at = (slug: string) => place[slug];
  return Object.fromEntries([
    ...collections.map((c) => [
      `list:${c.slug}`,
      at(c.slug) ? placed("collection", c.slug, at(c.slug)!) : collectionPage(c.slug, { nav: false }),
    ]),
    ...collections.map((c) => [`doc:${c.slug}`, documentPage(c.slug)]),
    ...globals.map((g) => [
      `global:${g.slug}`,
      at(g.slug) ? placed("global", g.slug, at(g.slug)!) : globalPage(g.slug),
    ]),
  ]);
});

export const withPages = helper(function withPages(
  base: Record<string, PageView>,
  collections: Listed[][],
  globals: Listed[][],
  place: Record<string, Placed> = {},
): Record<string, PageView> {
  return { ...base, ...pages(collections.flat(), globals.flat(), place) };
});
