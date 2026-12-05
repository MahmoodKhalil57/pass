import type { Access, FieldAccess, Where } from "payload";
import { idOf, roleOf } from "../lib/collections.ts";

export const usersRead: Access = ({ req }) =>
  !!req.user && (roleOf(req) !== "guest" || { id: { equals: req.user.id } });

export const selfOrManager: Access = ({ req, id }) => !!req.user && (roleOf(req) === "manager" || req.user.id === id);

export const roleUpdate: FieldAccess = ({ req }) => roleOf(req) === "manager";

export const never: FieldAccess = () => false;

export const passesRead: Access = ({ req }) =>
  !!req.user && (roleOf(req) !== "guest" || { guest: { equals: req.user.id } });

export const ownWords: FieldAccess = ({ req, doc }) =>
  !!req.user && idOf((doc as { guest?: unknown } | undefined)?.guest) === req.user.id;

export const linesRead: Access = async ({ req }) => {
  if (!req.user) return false;
  if (roleOf(req) !== "guest") return true;
  const { docs } = await req.payload.find({
    collection: "passes",
    where: { and: [{ guest: { equals: req.user.id } }, { status: { not_equals: "Expired" } }] },
    depth: 0,
    pagination: false,
  } as never);
  const seats = docs as unknown as { order: string; seat: number }[];
  if (!seats.length) return false;
  const own = seats.map((p): Where => ({ and: [{ order: { equals: p.order } }, { seat: { equals: p.seat } }] }));
  return { or: own };
};
