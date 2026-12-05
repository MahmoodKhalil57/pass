import { view, type Action, type KindData, type Tag, type Tone } from "saastemlycrm-design-system/contracts";
import { z } from "zod";
import { m } from "#i18n/messages.js";
import { getLocale } from "#i18n/runtime.js";
import { guestScreen, type GuestScreen } from "../../validators/screens.ts";

type Pass = NonNullable<GuestScreen["pass"]>;

const list = (items: { name: string }[]) => items.map((a) => a.name).join(", ");

const yes = (p: Pass): Action => ({
  label: m.pass_yes(),
  icon: "check",
  main: true,
  call: { path: "/pass/confirm", body: { allergens: p.suggested.map((a) => a.id), consent: true } },
  reply: true,
});

const none = (): Action => ({
  label: m.pass_none(),
  call: { path: "/pass/confirm", body: { allergens: [], consent: true } },
  reply: true,
});

const passActions = (p: Pass): Action[] => {
  if (p.status === "Confirmed")
    return [{ label: m.pass_change(), icon: "edit", call: { path: "/pass/revise" }, reply: true }];
  return [
    ...(p.suggested.length ? [yes(p)] : []),
    {
      label: m.pass_tell(),
      icon: "chat",
      fields: [{ name: "words", type: "textarea", label: m.pass_words(), required: true }],
      call: { path: "/pass/read" },
      reply: true,
    },
    {
      label: m.pass_choose(),
      icon: "list",
      fields: [
        {
          name: "allergens",
          type: "select",
          hasMany: true,
          label: m.pass_cant(),
          options: p.options.map((o) => ({ value: o.id, label: o.name })),
        },
        { name: "consent", type: "checkbox", label: m.pass_consent(), required: true },
      ],
      call: { path: "/pass/confirm" },
      reply: true,
    },
    ...(p.suggested.length ? [] : [none()]),
  ];
};

const passView = guestScreen.pipe(
  z.transform(({ pass: p }): KindData<"entries"> => {
    if (!p) return { items: [], empty: m.err_no_pass() };
    const confirmed = p.status === "Confirmed";
    return {
      items: [
        {
          heading: m.pass_heading({ seat: p.seat }),
          status: confirmed
            ? { label: m.pass_status_confirmed(), tone: "success" }
            : { label: m.pass_status_draft(), tone: "warning" },
          text: p.words,
          facts: confirmed
            ? [{ label: m.pass_cant(), value: p.allergens.length ? list(p.allergens) : m.pass_no_limits() }]
            : [],
          notice: confirmed
            ? undefined
            : {
                tone: p.suggested.length || !p.words ? "info" : "warning",
                text: p.suggested.length
                  ? m.pass_suggests({ list: list(p.suggested) })
                  : p.words
                    ? m.pass_none_found()
                    : m.pass_start(),
              },
          notes: [m.pass_consent()],
          actions: passActions(p),
        },
      ],
    };
  }),
);
export const passEntry = view("guest pass", passView);

const RESULT: Record<GuestScreen["menu"][number]["result"] | "traces", { tone: Tone; label: () => string }> = {
  clear: { tone: "info", label: () => m.menu_clear() },
  traces: { tone: "warning", label: () => m.menu_trace_tag() },
  change: { tone: "warning", label: () => m.menu_change() },
  conflict: { tone: "error", label: () => m.menu_conflict() },
  unknown: { tone: "neutral", label: () => m.menu_unknown() },
};

const COURSES = ["Starter", "Main", "Dessert"];
const RESULTS = ["clear", "traces", "change", "conflict", "unknown"];
const resultOf = (d: GuestScreen["menu"][number]) => (d.result === "clear" && d.traces.length ? "traces" : d.result);
const rank = (d: GuestScreen["menu"][number]) => (d.available ? RESULTS.indexOf(resultOf(d)) : RESULTS.length);

const menuView = guestScreen.pipe(
  z.transform(({ menu }): KindData<"list"> => {
    const dishes = menu.toSorted((a, b) => COURSES.indexOf(a.course) - COURSES.indexOf(b.course) || rank(a) - rank(b));
    return {
      note: menu.some((d) => d.result === "unknown") ? m.menu_unknown() : undefined,
      items: dishes.map((d, i) => ({
        overline: d.course === dishes[i - 1]?.course ? undefined : d.courseName,
        headline: d.name,
        image: { src: `photos/${d.id}.webp`, alt: m.photo_dish({ dish: d.name }) },
        supporting: [
          ...d.swaps.map((s) => m.swap_text(s)),
          ...(d.blocked.length ? [m.menu_blocked({ list: d.blocked.join(", ") })] : []),
          ...(d.traces.length ? [m.menu_traces({ list: d.traces.join(", ") })] : []),
        ].join(" · "),
        trailing: !d.available
          ? { text: m.menu_out(), tag: true, tone: "neutral" }
          : d.result === "unknown"
            ? undefined
            : { text: RESULT[resultOf(d)].label(), tag: true, tone: RESULT[resultOf(d)].tone },
      })),
    };
  }),
);
export const menuList = view("guest menu", menuView);

const IN_KITCHEN = ["Cooking", "Ready", "Served", "Returned"];

function dishStatus(d: GuestScreen["dishes"][number]): Tag {
  if (d.status === "Draft") return { label: m.dish_ordered(), tone: "neutral" };
  if (d.status === "Held") return { label: m.dish_later(), tone: "neutral" };
  return { label: d.statusName, tone: d.status === "Ready" || d.status === "Served" ? "success" : "info" };
}

const dishesView = guestScreen.pipe(
  z.transform(({ dishes }): KindData<"entries"> => ({
    empty: m.dish_empty(),
    items: dishes.map((d) => {
      const proof = IN_KITCHEN.includes(d.status) ? d.proof : [];
      return {
        id: d.id,
        heading: d.name,
        status: dishStatus(d),
        notes: d.checked ? proof.slice(0, -1) : proof,
        notice: d.checked && proof.length ? { tone: "success", text: proof.at(-1)! } : undefined,
      };
    }),
  })),
);
export const dishEntries = view("guest dishes", dishesView);

const CREDITS = "https://github.com/MahmoodKhalil57/pass/blob/main/public/photos/CREDITS.md";

const when = (iso: string) =>
  iso
    ? new Intl.DateTimeFormat(getLocale(), {
        weekday: "long",
        day: "numeric",
        month: "long",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      }).format(new Date(iso))
    : "";

const eveningView = guestScreen.pipe(
  z.transform(({ event, pass }): KindData<"tiles"> => ({
    look: "plain",
    fit: "md",
    alerts: event.notice ? [{ tone: "info", text: event.notice }] : [],
    items: [
      {
        image: { src: "photos/dining-room.webp", alt: m.photo_room() },
        overline: when(event.startsAt),
        heading: event.name,
        text: [pass ? m.evening_seat({ seat: pass.title, venue: event.venue }) : event.venue, event.welcome].join(". "),
        actions: [{ label: m.evening_credits(), href: CREDITS }],
      },
    ],
  })),
);
export const eveningTiles = view("evening", eveningView);

export const howList = (): KindData<"list"> => ({
  items: [
    { icon: "chat", headline: m.how_1(), supporting: m.how_1_text() },
    { icon: "list", headline: m.how_2(), supporting: m.how_2_text() },
    { icon: "shield", headline: m.how_3(), supporting: m.how_3_text() },
  ],
});
