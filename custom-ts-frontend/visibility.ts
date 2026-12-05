import { helper, type WidgetScope } from "saastemlycrm-design-system/contracts";

export const forRoles = helper(
  (...roles: string[]) =>
    ({ user }: WidgetScope) =>
      roles.includes(user.role ?? ""),
);
