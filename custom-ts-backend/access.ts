import type { Access, FieldAccess } from "payload";
import { roleOf } from "../lib/collections.ts";

export const usersRead: Access = ({ req }) =>
  !!req.user && (roleOf(req) !== "guest" || { id: { equals: req.user.id } });

export const selfOrPlanner: Access = ({ req, id }) => !!req.user && (roleOf(req) === "planner" || req.user.id === id);

export const roleUpdate: FieldAccess = ({ req }) => roleOf(req) === "planner";

/** Staff see the guest list; a guest sees only their own invitation. */
export const guestsRead: Access = ({ req }) =>
  !!req.user && (roleOf(req) !== "guest" || { user: { equals: req.user.id } });

export const changesRead: Access = ({ req }) => roleOf(req) === "caterer" || roleOf(req) === "planner";
