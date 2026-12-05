import { helper, type CollectionSettings } from "saastemlycrm-design-system/contracts";
import type { CollectionConfig } from "payload";
import type { Config } from "./config.ts";

export type Look = NonNullable<CollectionSettings["list"]>;

export const withLooks = helper(function withLooks(
  collections: Config<CollectionConfig>[],
  looks: Record<string, Look>,
): Config<CollectionConfig>[] {
  return collections.map((c) => {
    const look = looks[c.slug];
    if (!look) return c;
    const own = (c.custom ?? {}) as CollectionSettings;
    return { ...c, custom: { ...own, list: { ...look, ...own.list } } };
  });
});
