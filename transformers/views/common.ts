import type { ViewHeader, WidgetScope } from "saastemlycrm-design-system/contracts";
import { m } from "#i18n/messages.js";
import { getLocale } from "#i18n/runtime.js";

/** A date and time as people at the event read it (the demo clock is in UTC). */
export const when = (iso: string) =>
  iso
    ? new Intl.DateTimeFormat(getLocale(), {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      }).format(new Date(iso))
    : "";

const HEADING: Record<string, () => string> = {
  guest: () => m.home_guest(),
  planner: () => m.home_planner(),
  caterer: () => m.home_caterer(),
  captain: () => m.home_captain(),
};

const SUBTITLE: Record<string, () => string> = {
  guest: () => m.home_guest_subtitle(),
  planner: () => m.home_planner_subtitle(),
  caterer: () => m.home_caterer_subtitle(),
  captain: () => m.home_captain_subtitle(),
};

export const homeHeader = (_: unknown, { user }: WidgetScope): ViewHeader => ({
  eyebrow: m.home_eyebrow(),
  heading: HEADING[user.role ?? ""]?.() ?? m.home_planner(),
  subtitle: SUBTITLE[user.role ?? ""]?.(),
});
