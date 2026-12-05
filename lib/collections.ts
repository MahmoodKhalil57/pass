import type { Access } from "payload";
import { IS_TEMP_MOCK, TempMockError } from "saastemlycrm-design-system/env";

export { idOf, loggedIn, scalar } from "saastemlycrm-design-system/payload";

export type Role = "guest" | "waiter" | "kitchen" | "manager";

export const roleOf = (req: { user?: unknown }): Role | undefined =>
  (req.user as { role?: Role } | null | undefined)?.role;

const hasRole =
  (...roles: Role[]): Access =>
  ({ req }) =>
    roles.includes(roleOf(req) as Role);

export const nobody: Access = () => false;
export const staff = hasRole("waiter", "kitchen", "manager");
export const floor = hasRole("waiter", "manager");
export const kitchen = hasRole("kitchen", "manager");
export const manager = hasRole("manager");

export const NOW = demoNow();

function demoNow(): Date {
  if (IS_TEMP_MOCK) {
    return new Date("2026-11-20T19:40:00.000Z");
  } else {
    throw new TempMockError(
      "NOW is the demo's fixed clock (20 Nov 2026 19:40): due and check times need the real clock",
    );
  }
}
