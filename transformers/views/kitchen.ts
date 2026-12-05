import { view, type KindData, type Tone } from "saastemlycrm-design-system/contracts";
import { z } from "zod";
import { m } from "#i18n/messages.js";
import { guestsScreen, planScreen } from "../../validators/screens.ts";

const PASS_TONE: Record<string, Tone> = { Confirmed: "success", Draft: "warning", None: "neutral" };

const guestsView = guestsScreen.pipe(
  z.transform(({ rows }): KindData<"table"> => ({
    head: {
      count: rows.filter((r) => r.allergens.length).length,
      countTone: "warning",
      subhead: m.guests_subhead({ guests: rows.length }),
    },
    columns: [
      { key: "seat", label: m.guests_seat() },
      { key: "guest", label: m.guests_guest() },
      { key: "pass", label: m.guests_pass() },
      { key: "avoid", label: m.guests_avoid() },
      { key: "plates", label: m.guests_plates() },
    ],
    rows: rows.map((r) => ({
      seat: { text: m.passes_seat({ table: r.table, seat: String(r.seat) }), strong: true },
      guest: r.guest ? { text: r.guest, person: true } : { text: m.guests_unknown(), tone: "neutral" },
      pass: { text: r.statusName, tag: true, tone: PASS_TONE[r.status] ?? "neutral" },
      avoid: r.allergens.length
        ? { text: "", tags: r.allergens.map((label) => ({ label, tone: "error" as const })) }
        : r.status === "Confirmed"
          ? m.pass_no_limits()
          : "",
      plates: {
        text: "",
        marks: r.plates.map((p) => ({
          text: `${p.name} · ${p.statusName}`,
          tone: p.conflict ? ("error" as const) : p.status === "Served" ? ("success" as const) : undefined,
        })),
      },
    })),
    empty: m.guests_empty(),
  })),
);
export const guestsTable = view("guests and allergies", guestsView);

const planStats = planScreen.pipe(
  z.transform(({ covers, seated, dishes, stock, allergens }): KindData<"stats"> => {
    const toCook = dishes.reduce((n, d) => n + d.waiting + d.cooking, 0);
    const forecast = dishes.reduce((n, d) => n + d.forecast, 0);
    const short = stock.filter((s) => s.buy > 0).length;
    return {
      items: [
        {
          label: m.plan_covers(),
          value: `${seated} / ${covers}`,
          share: { value: covers ? Math.min(1, seated / covers) : 0 },
          main: true,
        },
        { label: m.plan_to_cook(), value: String(toCook), note: m.plan_to_cook_note() },
        {
          label: m.plan_forecast(),
          value: String(forecast),
          note: m.plan_forecast_note({ guests: Math.max(0, covers - seated) }),
        },
        {
          label: m.plan_short(),
          value: String(short),
          tone: short ? "warning" : "success",
          note: allergens.length
            ? m.plan_allergy_note({ guests: allergens.reduce((n, a) => n + a.guests, 0) })
            : undefined,
        },
      ],
    };
  }),
);
export const planSummary = view("tonight in numbers", planStats);

const dishChart = planScreen.pipe(
  z.transform(({ dishes }): KindData<"chart"> => ({
    label: m.plan_dishes_label(),
    chart: {
      kind: "bars",
      stacked: true,
      labels: dishes.map((d) => d.name),
      series: [
        { name: m.plan_served(), values: dishes.map((d) => d.served) },
        { name: m.plan_in_kitchen(), values: dishes.map((d) => d.waiting + d.cooking) },
        { name: m.plan_expected(), values: dishes.map((d) => d.forecast) },
      ],
      format: { unit: "count" },
    },
  })),
);
export const dishesChart = view("plates per dish", dishChart);

const cookView = planScreen.pipe(
  z.transform(({ dishes }): KindData<"table"> => ({
    columns: [
      { key: "dish", label: m.plan_dish() },
      { key: "course", label: m.plan_course() },
      { key: "waiting", label: m.plan_waiting(), align: "end" },
      { key: "cooking", label: m.plan_cooking(), align: "end" },
      { key: "forecast", label: m.plan_expected(), align: "end" },
      { key: "prep", label: m.plan_prep(), align: "end" },
    ],
    rows: dishes.map((d) => ({
      dish: { text: d.name, strong: true },
      course: d.courseName,
      waiting: d.waiting,
      cooking: d.cooking,
      forecast: d.forecast,
      prep: { text: String(d.waiting + d.forecast), strong: true },
    })),
    totals: true,
  })),
);
export const cookTable = view("what to cook", cookView);

const amount = (n: number, unit: string) => `${Math.round(n).toLocaleString()} ${unit}`;

const buyView = planScreen.pipe(
  z.transform(({ stock }): KindData<"table"> => ({
    head: { count: stock.filter((s) => s.buy > 0).length, countTone: "warning" },
    columns: [
      { key: "item", label: m.plan_ingredient() },
      { key: "need", label: m.plan_need(), align: "end" },
      { key: "onHand", label: m.plan_on_hand(), align: "end" },
      { key: "buy", label: m.plan_buy(), align: "end" },
    ],
    rows: stock.map((s) => ({
      item: { text: s.name, strong: true },
      need: amount(s.need, s.unit),
      onHand: {
        text: amount(s.onHand, s.unit),
        gauge: { value: Math.min(s.onHand, s.need), max: s.need || 1, tone: s.buy ? "warning" : "success" },
      },
      buy: s.buy
        ? { text: amount(s.buy, s.unit), tone: "warning", strong: true }
        : { text: m.plan_enough(), tone: "success" },
    })),
    empty: m.plan_nothing(),
  })),
);
export const buyTable = view("what to buy", buyView);

const allergenView = planScreen.pipe(
  z.transform(({ allergens }): KindData<"chart"> => ({
    label: m.plan_allergens_label(),
    chart: {
      kind: "bars",
      labels: allergens.map((a) => a.name),
      series: [{ name: m.plan_guests(), values: allergens.map((a) => a.guests) }],
      format: { unit: "count" },
    },
  })),
);
export const allergenChart = view("allergens tonight", allergenView);
