import { view, type Action, type KindData, type Tone } from "saastemlycrm-design-system/contracts";
import { z } from "zod";
import { m } from "#i18n/messages.js";
import { passesScreen, type PassesScreen } from "../../validators/screens.ts";

const TONE: Record<string, Tone> = { Confirmed: "success", Draft: "warning", Expired: "neutral" };

const issue = (s: PassesScreen): Action => ({
  label: m.passes_issue(),
  icon: "plus",
  main: true,
  fields: [
    {
      name: "guest",
      type: "select",
      label: m.passes_guest(),
      required: true,
      options: s.guests.map((g) => ({ value: g.id, label: g.name })),
    },
    {
      name: "seat",
      type: "select",
      label: m.passes_seat_label(),
      required: true,
      options: s.seats.map((x) => ({ value: x.id, label: x.name })),
    },
    {
      name: "language",
      type: "select",
      label: m.passes_language(),
      required: true,
      options: s.languages.map((x) => ({ value: x.id, label: x.name })),
    },
  ],
  call: { path: "/pass/issue" },
  reply: true,
});

const actionsFor = (p: PassesScreen["passes"][number]): Action[] =>
  p.status === "Expired"
    ? []
    : [
        {
          label: m.passes_reissue(),
          call: { path: `/pass/${p.id}/reissue` },
          confirm: { heading: m.passes_reissue_heading(), label: m.passes_reissue() },
          reply: true,
        },
        {
          label: m.passes_expire(),
          call: { path: `/pass/${p.id}/expire` },
          confirm: { heading: m.passes_expire_heading(), label: m.passes_expire(), tone: "error" },
          reply: true,
        },
      ];

const passesView = passesScreen.pipe(
  z.transform((s): KindData<"table"> => ({
    head: {
      actions: s.guests.length && s.seats.length ? [issue(s)] : [],
      subhead: m.passes_subhead({ open: s.passes.filter((p) => p.status !== "Expired").length }),
    },
    columns: [
      { key: "seat", label: m.guests_seat() },
      { key: "guest", label: m.guests_guest() },
      { key: "language", label: m.passes_language() },
      { key: "avoid", label: m.guests_avoid() },
      { key: "status", label: m.passes_status() },
      { key: "actions", label: m.passes_actions(), hideLabel: true, align: "end" },
    ],
    rows: s.passes.map((p) => ({
      seat: { text: p.title, strong: true },
      guest: { text: p.guest, person: true },
      language: p.language,
      avoid: p.allergens.length
        ? { text: "", tags: p.allergens.map((label) => ({ label, tone: "error" as const })) }
        : p.status === "Confirmed"
          ? m.pass_no_limits()
          : "",
      status: { text: p.statusName, tag: true, tone: TONE[p.status] ?? "neutral" },
      actions: { text: "", actions: actionsFor(p) },
    })),
    empty: m.passes_empty(),
  })),
);
export const passesTable = view("passes", passesView);

const passStats = passesScreen.pipe(
  z.transform(({ passes }): KindData<"stats"> => {
    const open = passes.filter((p) => p.status !== "Expired");
    return {
      items: [
        { label: m.passes_confirmed(), value: String(open.filter((p) => p.status === "Confirmed").length), main: true },
        {
          label: m.passes_waiting(),
          value: String(open.filter((p) => p.status === "Draft").length),
          tone: open.some((p) => p.status === "Draft") ? "warning" : undefined,
        },
        { label: m.passes_with_allergies(), value: String(open.filter((p) => p.allergens.length).length) },
      ],
    };
  }),
);
export const passesSummary = view("passes in numbers", passStats);
