import { view, type Cell, type KindData } from "saastemlycrm-design-system/contracts";
import { z } from "zod";
import { m } from "#i18n/messages.js";
import { planScreen } from "../../validators/screens.ts";
import { needsCell } from "./planner.ts";

const countsStatsView = planScreen.pipe(
  z.transform(({ guests, counts, event }): KindData<"stats"> => {
    const coming = guests.filter((g) => g.rsvp === "Attending");
    const plates = counts.flatMap((c) => c.dishes).reduce((n, d) => n + d.plates, 0);
    const special = counts
      .flatMap((c) => c.dishes)
      .filter((d) => d.kind === "Special")
      .reduce((n, d) => n + d.plates, 0);
    const open = counts.reduce((n, c) => n + c.open, 0);
    return {
      head: { subhead: event.statusName },
      items: [
        { label: m.stat_attending(), value: String(coming.length), main: true },
        { label: m.stat_plates(), value: String(plates) },
        { label: m.stat_specials(), value: String(special) },
        {
          label: m.stat_open(),
          value: String(open),
          tone: open ? "warning" : "success",
          note: m.stat_open_note(),
        },
      ],
    };
  }),
);
export const countStats = view("counts in numbers", countsStatsView);

const countsChartView = planScreen.pipe(
  z.transform(({ counts }): KindData<"chart"> => {
    const dishes = counts.flatMap((c) => c.dishes);
    return {
      label: m.chart_plates(),
      chart: {
        kind: "bars",
        labels: dishes.map((d) => d.name),
        series: [{ name: m.chart_plates_series(), values: dishes.map((d) => d.plates) }],
        format: { unit: "count" },
      },
    };
  }),
);
export const countsChart = view("plates per dish", countsChartView);

const countsTableView = planScreen.pipe(
  z.transform(({ counts }): KindData<"table"> => ({
    columns: [
      { key: "course", label: m.col_course() },
      { key: "dish", label: m.col_dish() },
      { key: "plates", label: m.col_plates(), align: "end" },
    ],
    rows: counts.flatMap((c) => [
      ...c.dishes.map((d) => ({
        course: c.courseName,
        dish:
          d.kind === "Special" ? { text: d.name, marks: [{ text: m.meal_special(), tone: "info" as const }] } : d.name,
        plates: { text: String(d.plates), strong: true },
      })),
      ...(c.open
        ? [{ course: c.courseName, dish: { text: m.meal_open(), tone: "warning" as const }, plates: String(c.open) }]
        : []),
    ]),
  })),
);
export const countsTable = view("catering counts", countsTableView);

const mealCell = (kind: string, name: string): Cell =>
  kind === "special"
    ? { text: name, marks: [{ text: m.meal_special(), tone: "info" }] }
    : kind === "unplanned"
      ? { text: m.meal_unplanned(), tone: "error" }
      : kind === "open"
        ? { text: m.meal_open(), tone: "warning" }
        : name;

const dietaryView = planScreen.pipe(
  z.transform(({ guests }): KindData<"table"> => {
    const rows = guests.filter((g) => g.rsvp === "Attending" && g.needs.length);
    return {
      head: { count: rows.length },
      empty: m.dietary_empty(),
      columns: [
        { key: "guest", label: m.col_guest() },
        { key: "place", label: m.col_place() },
        { key: "needs", label: m.col_needs() },
        { key: "note", label: m.col_note() },
        { key: "Starter", label: m.col_starter() },
        { key: "Main", label: m.col_main() },
        { key: "Dessert", label: m.col_dessert() },
      ],
      rows: rows.map((g) => ({
        guest: { text: g.name, person: true },
        place: g.place || { text: m.place_none(), tone: "warning" },
        needs: needsCell(g),
        note: g.note,
        ...Object.fromEntries(g.meals.map((x) => [x.course, mealCell(x.kind, x.name)])),
      })),
    };
  }),
);
export const dietaryTable = view("dietary requirements", dietaryView);

const matrixView = planScreen.pipe(
  z.transform(({ matrix }): KindData<"table"> => {
    const used = matrix.allergens.flatMap((a, i) => (matrix.dishes.some((d) => d.contains[i]) ? [{ a, i }] : []));
    return {
      size: "sm",
      columns: [
        { key: "dish", label: m.col_dish() },
        { key: "course", label: m.col_course() },
        ...used.map(({ a, i }) => ({ key: `a${i}`, label: a })),
        { key: "diets", label: m.col_suits() },
      ],
      rows: matrix.dishes.map((d) => ({
        dish:
          d.kind === "Special"
            ? { text: d.name, marks: [{ text: m.meal_special(), tone: "info" as const }] }
            : { text: d.name, strong: true },
        course: d.courseName,
        ...Object.fromEntries(
          used.map(({ i }) => [`a${i}`, d.contains[i] ? { text: m.matrix_yes(), tone: "error" as const } : ""]),
        ),
        diets: d.diets.join(", "),
      })),
    };
  }),
);
export const allergenMatrix = view("allergen matrix", matrixView);

const amount = (n: number, unit: string) => `${Math.round(n).toLocaleString()} ${unit}`;

const shoppingView = planScreen.pipe(
  z.transform(({ shopping }): KindData<"table"> => ({
    head: { count: shopping.filter((s) => s.buy > 0).length, countTone: "warning" },
    empty: m.shopping_empty(),
    columns: [
      { key: "item", label: m.col_ingredient() },
      { key: "need", label: m.col_need(), align: "end" },
      { key: "onHand", label: m.col_on_hand(), align: "end" },
      { key: "buy", label: m.col_buy(), align: "end" },
    ],
    rows: shopping.map((s) => ({
      item: { text: s.name, strong: true },
      need: amount(s.need, s.unit),
      onHand: {
        text: amount(s.onHand, s.unit),
        gauge: { value: Math.min(s.onHand, s.need), max: s.need || 1, tone: s.buy ? "warning" : "success" },
      },
      buy: s.buy
        ? { text: amount(s.buy, s.unit), tone: "warning", strong: true }
        : { text: m.shopping_enough(), tone: "success" },
    })),
  })),
);
export const shoppingTable = view("buy list", shoppingView);

const changesView = planScreen.pipe(
  z.transform(({ changes }): KindData<"table"> => ({
    head: { count: changes.filter((c) => c.status === "Requested").length, countTone: "warning" },
    empty: m.changes_empty(),
    columns: [
      { key: "change", label: m.col_change() },
      { key: "summary", label: m.col_details() },
      { key: "status", label: m.col_status() },
      { key: "actions", label: m.col_actions(), hideLabel: true, align: "end" },
    ],
    rows: changes.map((c) => ({
      change: { text: c.title, strong: true },
      summary: c.summary,
      status: {
        text: c.statusName,
        tag: true,
        tone: c.status === "Accepted" ? "success" : c.status === "Refused" ? "error" : "warning",
      },
      actions: {
        text: "",
        actions:
          c.status === "Requested"
            ? [
                { label: m.act_accept(), main: true, call: { path: `/act/change/${c.id}/acceptChange` }, reply: true },
                { label: m.act_refuse(), call: { path: `/act/change/${c.id}/refuse` }, reply: true },
              ]
            : [],
      },
    })),
  })),
);
export const changesTable = view("late changes", changesView);
