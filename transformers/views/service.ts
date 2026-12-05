import {
  view,
  type Action,
  type Entry,
  type KindData,
  type Tone,
  type ViewHeader,
  type WidgetScope,
} from "saastemlycrm-design-system/contracts";
import { z } from "zod";
import { m } from "#i18n/messages.js";
import { serviceScreen, type Line, type ServiceScreen } from "../../validators/screens.ts";

type Order = ServiceScreen["orders"][number];

const HEADING: Record<string, () => string> = {
  guest: () => m.home_guest(),
  waiter: () => m.home_waiter(),
  kitchen: () => m.home_kitchen(),
};

export const homeHeader = (_: unknown, { user }: WidgetScope): ViewHeader => ({
  eyebrow: m.home_eyebrow(),
  heading: HEADING[user.role ?? ""]?.() ?? m.home_manager(),
  ...(user.role === "guest" ? { subtitle: m.home_guest_subtitle() } : {}),
});

const TONES: Record<string, Tone> = { Fired: "info", Cooking: "warning", Ready: "success", Returned: "error" };

const small = (line: Line) => line.dish.toLowerCase();

const step = (line: Line, event: string, label: string): Action => ({
  label,
  call: { path: `/lines/${line.id}/move`, body: { event } },
  reply: true,
});

const voided = (line: Line): Action => ({
  label: m.act_void({ dish: small(line) }),
  call: { path: `/lines/${line.id}/move`, body: { event: "void" } },
  confirm: { heading: m.act_void_heading(), label: m.act_void_yes(), tone: "error" },
  reply: true,
});

const limits = (line: Line) => !!line.pass?.allergens.length;

function notice(line: Line): Entry["notice"] {
  const { pass } = line;
  if (!pass) return undefined;
  if (!pass.confirmed) return { tone: "warning", text: m.entry_unconfirmed() };
  if (!limits(line)) return undefined;
  const list = pass.allergens.join(", ");
  if (line.conflict) return { tone: "error", text: m.err_conflict() };
  if (line.stale) return { tone: "error", text: `${m.entry_allergy({ list })}. ${m.entry_stale()}` };
  if (line.checked) return { tone: "success", text: m.entry_checked({ list, name: line.checker }) };
  return { tone: line.status === "Cooking" ? "error" : "warning", text: m.entry_allergy({ list }) };
}

const entry = (line: Line, actions: Action[]): Entry => ({
  id: line.id,
  heading: line.dish,
  meta: [m.entry_seat({ seat: line.seat })],
  status: { label: line.statusName, tone: TONES[line.status] ?? "neutral" },
  facts: [
    ...line.swaps.map((s) => ({ label: m.entry_swap(), value: m.swap_text(s) })),
    ...(line.traces.length ? [{ label: m.entry_traces(), value: line.traces.join(", ") }] : []),
    ...(line.cook ? [{ label: m.entry_cook(), value: line.cook }] : []),
  ],
  notice: notice(line),
  notes: line.status === "Cooking" && limits(line) && !line.checked ? [m.entry_needs_check({ name: line.cook })] : [],
  actions,
});

function floorActions(line: Line): Action[] {
  const dish = small(line);
  switch (line.status) {
    case "Held":
      return [step(line, "fire", m.act_fire({ dish }))];
    case "Draft":
    case "Fired":
    case "Cooking":
      return [voided(line)];
    case "Ready":
      return [step(line, "serve", m.act_serve({ dish }))];
    default:
      return [];
  }
}

const check = (line: Line, pass: NonNullable<Line["pass"]>): Action => ({
  label: m.act_check({ dish: small(line) }),
  call: { path: `/lines/${line.id}/check`, body: { version: pass.version } },
  reply: true,
});

const outdated = (line: Line) => !!line.pass && (!line.pass.confirmed || (limits(line) && !line.checked));

function kitchenActions(line: Line): Action[] {
  const dish = small(line);
  const refire = () => step(line, "refire", m.act_refire({ dish }));
  switch (line.status) {
    case "Fired":
      return [step(line, "start", m.act_start({ dish }))];
    case "Cooking":
      return [
        step(line, "plate", m.act_plate({ dish })),
        ...(line.pass?.confirmed && limits(line) && !line.checked && !line.conflict ? [check(line, line.pass)] : []),
        ...(line.conflict ? [refire()] : []),
      ];
    case "Ready":
      return outdated(line) ? [step(line, "recheck", m.act_recheck({ dish })), refire()] : [];
    case "Returned":
      return [refire()];
    default:
      return [];
  }
}

const due = (line: Line) => line.dueAt ?? "9";
const byDue = (a: Line, b: Line) => due(a).localeCompare(due(b));
const firstDue = (o: Order) => o.lines.map(due).toSorted()[0] ?? "9";

const ordersView = serviceScreen.pipe(z.transform(({ orders }) => orders));
export const floorOrders = view("floor", ordersView);

const ticketsView = serviceScreen.pipe(
  z.transform(({ orders }) => orders.toSorted((a, b) => firstDue(a).localeCompare(firstDue(b)))),
);
export const kitchenTickets = view("kitchen", ticketsView);

export const orderKey = (o: Order) => o.id;
export const floorTitle = (o: Order) => o.table;
export const ticketTitle = (o: Order) => o.table;

export const floorEntries = (o: Order): KindData<"entries"> => ({
  head: {
    actions: o.lines.some((x) => x.status === "Draft")
      ? [{ label: m.act_fire_all(), icon: "send", main: true, call: { path: `/lines/fire/${o.id}` }, reply: true }]
      : [],
  },
  items: o.lines.map((x) => entry(x, floorActions(x))),
});

export const ticketEntries = (o: Order): KindData<"entries"> => ({
  items: o.lines.toSorted(byDue).map((x) => entry(x, kitchenActions(x))),
});

const readyView = serviceScreen.pipe(
  z.transform(({ orders }): KindData<"list"> => ({
    items: orders.flatMap((o) =>
      o.lines
        .filter((x) => x.status === "Ready")
        .map((x) => ({
          headline: x.dish,
          supporting: `${o.table}, ${m.entry_seat({ seat: x.seat })}`,
          actions: floorActions(x),
        })),
    ),
  })),
);
export const readyList = view("ready to serve", readyView);

const dueView = serviceScreen.pipe(
  z.transform(({ now, orders }): KindData<"countdown"> => ({
    now,
    items: orders
      .flatMap((o) =>
        o.lines.flatMap((x) =>
          x.dueAt && x.status !== "Ready" ? [{ label: x.dish, due: x.dueAt, supporting: o.table }] : [],
        ),
      )
      .toSorted((a, b) => a.due.localeCompare(b.due)),
  })),
);
export const dueNext = view("due next", dueView);
