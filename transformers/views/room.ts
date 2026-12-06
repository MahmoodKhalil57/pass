import { view, type Action, type KindData } from "saastemlycrm-design-system/contracts";
import { z } from "zod";
import { m } from "#i18n/messages.js";
import { planScreen, type GuestRow, type PlanScreen } from "../../validators/screens.ts";

const coming = (s: PlanScreen) => s.guests.filter((g) => g.rsvp === "Attending");
const doorsOpen = (s: PlanScreen) => s.event.status === "On the night";

const arrivalsView = planScreen.pipe(
  z.transform((s): KindData<"stats"> => {
    const all = coming(s);
    const here = all.filter((g) => g.arrival === "Checked in").length;
    return {
      head: { subhead: s.event.statusName },
      items: [
        {
          label: m.stat_arrived(),
          value: `${here} / ${all.length}`,
          share: { value: all.length ? here / all.length : 0 },
          main: true,
        },
        { label: m.stat_needs(), value: String(all.filter((g) => g.needs.length).length) },
        {
          label: m.stat_specials(),
          value: String(all.reduce((n, g) => n + g.meals.filter((x) => x.kind === "special").length, 0)),
        },
      ],
    };
  }),
);
export const arrivalStats = view("arrivals", arrivalsView);

const checkIn = (g: GuestRow): Action => ({
  label: m.act_check_in({ name: g.name }),
  call: { path: `/act/check-in/${g.id}` },
  reply: true,
});

/** One card per table, so every guest's Check in button is on screen without scrolling. */
export const checkInTable = (t: PlanScreen["tables"][number], s: PlanScreen): KindData<"list"> => ({
  head: {
    count: t.guests.filter((g) => g.arrival === "Checked in").length,
    subhead: m.table_arrived({
      here: t.guests.filter((g) => g.arrival === "Checked in").length,
      seated: t.guests.length,
    }),
  },
  note: doorsOpen(s) ? undefined : m.checkin_closed(),
  empty: m.table_empty(),
  items: t.guests.map((g) => ({
    overline: m.seat_n({ seat: g.seat }),
    headline: g.name,
    supporting: g.needs.length ? m.needs_list({ list: g.needs.join(", ") }) : undefined,
    trailing:
      g.arrival === "Checked in"
        ? { text: m.arrived(), tag: true as const, tone: "success" as const }
        : { text: m.expected(), tag: true as const, tone: "neutral" as const },
    actions: doorsOpen(s) && g.arrival !== "Checked in" ? [checkIn(g)] : [],
  })),
});

export const serviceTables = view("tables on the night", planScreen.pipe(z.transform(({ tables }) => tables)));

const nextOf = (g: GuestRow) => g.meals.find((x) => !g.served.includes(x.course));

export const serviceList = (t: PlanScreen["tables"][number]): KindData<"list"> => ({
  head: { count: t.guests.filter((g) => g.arrival === "Checked in").length },
  empty: m.table_empty(),
  items: t.guests.map((g) => {
    const next = nextOf(g);
    const special = !!next && (next.kind === "special" || next.kind === "unplanned");
    const here = g.arrival === "Checked in";
    const dish = next
      ? `${next.courseName}: ${next.kind === "open" ? m.meal_open() : next.kind === "unplanned" ? m.meal_unplanned() : next.name}`
      : m.all_served();
    return {
      overline: m.seat_n({ seat: g.seat }),
      headline: g.name,
      icon: special ? ("star" as const) : undefined,
      supporting: [dish, ...(g.needs.length ? [m.needs_list({ list: g.needs.join(", ") })] : [])].join(" · "),
      trailing: special
        ? { text: m.meal_special(), tag: true as const, tone: "error" as const }
        : g.needs.length
          ? { text: g.needs.join(", "), tag: true as const, tone: "warning" as const }
          : {
              text: here ? m.arrived() : m.expected(),
              tag: true as const,
              tone: here ? ("success" as const) : ("neutral" as const),
            },
      actions:
        next && here
          ? [
              {
                label: m.act_serve({ course: next.courseName.toLowerCase(), name: g.name }),
                call: { path: `/act/serve/${g.id}`, body: { course: next.course } },
                reply: true,
              },
            ]
          : [],
    };
  }),
});
