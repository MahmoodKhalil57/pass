import { view, type Action, type Cell, type KindData, type Tone } from "saastemlycrm-design-system/contracts";
import { z } from "zod";
import { m } from "#i18n/messages.js";
import { planScreen, type GuestRow, type PlanScreen } from "../../validators/screens.ts";
import { when } from "./common.ts";

const attending = (s: PlanScreen) => s.guests.filter((g) => g.rsvp === "Attending");
const RSVP_TONE: Record<string, Tone> = { Attending: "success", Declined: "neutral", "No reply": "warning" };

const NEXT: Record<string, { event: string; label: () => string }> = {
  Planning: { event: "send", label: () => m.act_send() },
  "Invitations sent": { event: "lock", label: () => m.act_lock() },
  "Final count locked": { event: "open", label: () => m.act_open() },
  "On the night": { event: "close", label: () => m.act_close() },
};

const eventAction = (status: string): Action[] => {
  const next = NEXT[status];
  if (!next) return [];
  return [
    {
      label: next.label(),
      icon: "send",
      main: true,
      call: { path: `/act/event/${next.event}` },
      ...(next.event === "lock"
        ? { confirm: { heading: m.act_lock_heading(), text: m.act_lock_text(), label: m.act_lock() } }
        : {}),
      reply: true,
    },
  ];
};

const specials = (g: GuestRow) => g.meals.filter((x) => x.kind === "special" || x.kind === "unplanned").length;
const open = (g: GuestRow) => g.meals.filter((x) => x.kind === "open").length;

const overviewView = planScreen.pipe(
  z.transform((s): KindData<"stats"> => {
    const coming = attending(s);
    const replied = s.guests.filter((g) => g.rsvp !== "No reply").length;
    return {
      head: { actions: eventAction(s.event.status), subhead: s.event.statusName },
      items: [
        {
          label: m.stat_replied(),
          value: `${replied} / ${s.guests.length}`,
          share: { value: s.guests.length ? replied / s.guests.length : 0 },
          main: true,
        },
        { label: m.stat_attending(), value: String(coming.length) },
        {
          label: m.stat_seated(),
          value: `${coming.filter((g) => g.seated).length} / ${coming.length}`,
          tone: coming.every((g) => g.seated) ? "success" : "warning",
        },
        {
          label: m.stat_choices(),
          value: String(coming.reduce((n, g) => n + open(g), 0)),
          note: m.stat_choices_note(),
          tone: coming.some((g) => open(g)) ? "warning" : "success",
        },
        { label: m.stat_specials(), value: String(coming.reduce((n, g) => n + specials(g), 0)) },
      ],
    };
  }),
);
export const overviewStats = view("event overview", overviewView);

const datesView = planScreen.pipe(
  z.transform(({ now, event }): KindData<"countdown"> => ({
    now,
    items: [
      { label: m.date_rsvp(), due: event.rsvpBy, supporting: when(event.rsvpBy) },
      { label: m.date_final(), due: event.finalCountBy, supporting: when(event.finalCountBy) },
      { label: m.date_event(), due: event.startsAt, supporting: when(event.startsAt) },
    ].filter((x) => x.due),
  })),
);
export const keyDates = view("key dates", datesView);

const seat = (g: GuestRow): Action => ({
  label: m.act_seat({ name: g.name }),
  call: { path: `/act/seat/${g.id}` },
  reply: true,
});

const todoView = planScreen.pipe(
  z.transform((s): KindData<"list"> => {
    const waiting = s.guests.filter((g) => g.rsvp === "No reply");
    const unseated = attending(s).filter((g) => !g.seated);
    const refused = s.changes.filter((c) => c.status === "Refused");
    return {
      empty: m.todo_empty(),
      items: [
        ...(waiting.length
          ? [
              {
                icon: "mail" as const,
                headline: m.todo_no_reply({ count: waiting.length }),
                supporting: waiting.map((g) => g.name).join(", "),
                actions: [{ label: m.act_remind(), call: { path: "/act/remind" }, reply: true }],
              },
            ]
          : []),
        ...unseated.map((g) => ({
          icon: "user" as const,
          headline: m.todo_unseated({ name: g.name }),
          supporting: g.needs.length ? m.needs_list({ list: g.needs.join(", ") }) : undefined,
          actions: [seat(g)],
        })),
        ...refused.map((c) => ({
          icon: "warning" as const,
          headline: m.todo_refused({ change: c.title }),
          supporting: c.summary,
        })),
      ],
    };
  }),
);
export const todoList = view("to do", todoView);

const mealCell = (g: GuestRow, course: string): Cell => {
  const meal = g.meals.find((x) => x.course === course);
  if (!meal) return "";
  if (meal.kind === "open") return { text: m.meal_open(), tone: "warning" };
  if (meal.kind === "unplanned") return { text: m.meal_unplanned(), tone: "error" };
  return meal.kind === "special" ? { text: meal.name, marks: [{ text: m.meal_special(), tone: "info" }] } : meal.name;
};

export const needsCell = (g: GuestRow): Cell =>
  g.needs.length ? { text: "", tags: g.needs.map((label) => ({ label, tone: "error" as const })) } : "";

const guestsView = planScreen.pipe(
  z.transform((s): KindData<"table"> => ({
    head: { count: s.guests.length },
    columns: [
      { key: "guest", label: m.col_guest() },
      { key: "rsvp", label: m.col_rsvp() },
      { key: "place", label: m.col_place() },
      { key: "needs", label: m.col_needs() },
      { key: "Starter", label: m.col_starter() },
      { key: "Main", label: m.col_main() },
      { key: "Dessert", label: m.col_dessert() },
    ],
    rows: s.guests.map((g) => ({
      href: `/collections/guests/${g.id}`,
      guest: { text: g.name, person: true },
      rsvp: { text: g.rsvpName, tag: true, tone: RSVP_TONE[g.rsvp] ?? "neutral" },
      place: g.place || (g.rsvp === "Attending" ? { text: m.place_none(), tone: "warning" } : ""),
      needs: needsCell(g),
      Starter: mealCell(g, "Starter"),
      Main: mealCell(g, "Main"),
      Dessert: mealCell(g, "Dessert"),
    })),
  })),
);
export const guestsTable = view("guest list", guestsView);

const seatingView = planScreen.pipe(z.transform(({ tables }) => tables));
export const seatingTables = view("seating plan", seatingView);
export const tableKey = (t: PlanScreen["tables"][number]) => t.id;
export const tableTitle = (t: PlanScreen["tables"][number]) => t.name;

export const seatList = (t: PlanScreen["tables"][number]): KindData<"list"> => ({
  head: { count: t.guests.length, subhead: m.table_seats({ taken: t.guests.length, seats: t.seats }) },
  empty: m.table_empty(),
  items: t.guests.map((g) => {
    const special = g.meals.some((x) => x.kind === "special" || x.kind === "unplanned");
    return {
      overline: m.seat_n({ seat: g.seat }),
      headline: g.name,
      supporting: g.meals
        .map((x) => (x.kind === "open" ? m.meal_open() : x.kind === "unplanned" ? m.meal_unplanned() : x.name))
        .join(" · "),
      icon: special ? ("star" as const) : undefined,
      trailing: special
        ? { text: m.meal_special(), tag: true as const, tone: "info" as const }
        : g.needs.length
          ? { text: g.needs.join(", "), tag: true as const, tone: "error" as const }
          : undefined,
    };
  }),
});
