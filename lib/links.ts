import { links } from "saastemlycrm-design-system/contracts";

export const COLLECTIONS = [
  "users",
  "tables",
  "ingredients",
  "dishes",
  "orders",
  "passes",
  "order-lines",
  "notifications",
  "bookmarks",
  "guide-topics",
  "tours",
] as const;

export const GLOBALS = ["branding"] as const;

export const VIEWS = ["/"] as const;

export type CollectionSlug = (typeof COLLECTIONS)[number];
export type GlobalSlug = (typeof GLOBALS)[number];
export type ViewPath = (typeof VIEWS)[number];

export const { doc, list, create, global, view } = links<CollectionSlug, GlobalSlug, ViewPath>();
