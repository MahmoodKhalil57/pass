import type { Access } from "payload";
import { IS_TEMP_MOCK, TempMockError } from "saastemlycrm-design-system/env";

export { idOf, loggedIn, scalar } from "saastemlycrm-design-system/payload";

export type Role = "planner" | "guest" | "caterer" | "captain";

export const roleOf = (req: { user?: unknown }): Role | undefined =>
  (req.user as { role?: Role } | null | undefined)?.role;

const hasRole =
  (...roles: Role[]): Access =>
  ({ req }) =>
    roles.includes(roleOf(req) as Role);

export const nobody: Access = () => false;
export const staff = hasRole("planner", "caterer", "captain");
export const planner = hasRole("planner");
export const caterer = hasRole("caterer", "planner");
export const captain = hasRole("captain", "planner");

export const NOW = demoNow();

function demoNow(): Date {
  if (IS_TEMP_MOCK) {
    return new Date("2026-11-20T10:00:00.000Z");
  } else {
    throw new TempMockError(
      "NOW is the demo's fixed clock (20 Nov 2026 10:00, between the reply-by date and the final count): deadlines need the real clock",
    );
  }
}
