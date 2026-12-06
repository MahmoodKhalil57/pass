import { view, type Action, type KindData, type Tag } from "saastemlycrm-design-system/contracts";
import { z } from "zod";
import { m } from "#i18n/messages.js";
import { meScreen, type MeScreen } from "../../validators/screens.ts";
import { when } from "./common.ts";

type Guest = NonNullable<MeScreen["guest"]>;

const CREDITS = "https://github.com/MahmoodKhalil57/pass/blob/main/public/photos/CREDITS.md";

const invitationView = meScreen.pipe(
  z.transform(({ event, guest }): KindData<"tiles"> => ({
    look: "plain",
    fit: "sm",
    alerts:
      guest?.rsvp === "No reply"
        ? [{ tone: "warning", text: m.invite_reply_by({ date: when(event.rsvpBy) }) }]
        : guest?.place && event.status === "On the night"
          ? [{ tone: "info", text: m.invite_your_place({ place: guest.place }) }]
          : [],
    items: [
      {
        image: { src: "photos/dining-room.webp", alt: m.photo_room() },
        overline: when(event.startsAt),
        heading: event.name,
        text: `${event.venue}. ${event.welcome}`,
        actions: [{ label: m.photo_credits(), href: CREDITS }],
      },
    ],
  })),
);
export const invitationTiles = view("invitation", invitationView);

const answer = (label: string, value: "Attending" | "Declined", main = false): Action => ({
  label,
  ...(main ? { main: true, icon: "check" as const } : {}),
  call: { path: "/act/rsvp", body: { answer: value } },
  reply: true,
});

const RSVP_TONE: Record<string, Tag["tone"]> = { Attending: "success", Declined: "neutral", "No reply": "warning" };

const replyView = meScreen.pipe(
  z.transform(({ guest, event }): KindData<"entries"> => {
    if (!guest) return { items: [], empty: m.err_no_invitation() };
    const late = ["Final count locked", "On the night"].includes(event.status);
    return {
      items: [
        {
          heading: guest.name,
          status: { label: guest.rsvpName, tone: RSVP_TONE[guest.rsvp] ?? "neutral" },
          facts: [
            ...(guest.place ? [{ label: m.reply_place(), value: guest.place }] : []),
            { label: m.reply_by(), value: when(event.rsvpBy) },
          ],
          notice: late ? { tone: "info", text: m.reply_late() } : undefined,
          actions:
            guest.rsvp === "Attending"
              ? [answer(m.reply_decline(), "Declined")]
              : guest.rsvp === "Declined"
                ? [answer(m.reply_accept(), "Attending", true)]
                : [answer(m.reply_accept(), "Attending", true), answer(m.reply_decline(), "Declined")],
        },
      ],
    };
  }),
);
export const replyEntry = view("your reply", replyView);

const listed = (g: Guest) => [...g.allergens, ...g.diets].map((x) => x.name);

const tell = (s: MeScreen, g: Guest): Action => ({
  label: listed(g).length ? m.needs_change() : m.needs_tell(),
  icon: "edit",
  main: !g.consent,
  fields: [
    {
      name: "allergens",
      type: "select",
      hasMany: true,
      label: m.needs_allergens(),
      options: s.allergenOptions.map((o) => ({ value: o.id, label: o.name })),
    },
    {
      name: "diets",
      type: "select",
      hasMany: true,
      label: m.needs_diets(),
      options: s.dietOptions.map((o) => ({ value: o.id, label: o.name })),
    },
    { name: "note", type: "text", label: m.needs_note() },
    { name: "consent", type: "checkbox", label: m.needs_consent(), required: true },
  ],
  call: { path: "/act/requirements" },
  reply: true,
});

const needsView = meScreen.pipe(
  z.transform((s): KindData<"entries"> => {
    const g = s.guest;
    if (!g) return { items: [] };
    const list = listed(g);
    return {
      items: [
        {
          heading: m.needs_heading(),
          status: g.consent
            ? { label: m.needs_shared(), tone: "success" }
            : { label: m.needs_not_told(), tone: "warning" },
          facts: g.consent
            ? [
                { label: m.needs_cant(), value: list.length ? list.join(", ") : m.needs_none() },
                ...(g.note ? [{ label: m.needs_note(), value: g.note }] : []),
              ]
            : [],
          notes: [m.needs_privacy()],
          actions: [tell(s, g)],
        },
      ],
    };
  }),
);
export const needsEntry = view("dietary requirements", needsView);

const choose = (id: string, name: string): Action => ({
  label: m.menu_choose({ dish: name }),
  call: { path: "/act/meal", body: { dish: id } },
  reply: true,
});

const menuView = meScreen.pipe(
  z.transform(({ guest, courses }): KindData<"list"> => {
    const coming = guest?.rsvp === "Attending";
    return {
      note: guest?.consent ? undefined : m.menu_tell_first(),
      items: courses.flatMap((c) => {
        const meal = guest?.meals.find((x) => x.course === c.course);
        const served = guest?.served.includes(c.course);
        const special =
          meal?.kind === "special" || meal?.kind === "unplanned"
            ? [
                {
                  overline: c.courseName,
                  icon: "star" as const,
                  headline: meal.kind === "special" ? meal.name : m.menu_special_planning(),
                  supporting: m.menu_special_text(),
                  trailing: {
                    text: served ? m.menu_served() : m.menu_special(),
                    tag: true as const,
                    tone: "success" as const,
                  },
                },
              ]
            : [];
        return [
          ...special,
          ...c.options.map((o, i) => ({
            overline: !special.length && i === 0 ? c.courseName : undefined,
            headline: o.name,
            image: o.photo ? { src: o.photo, alt: m.photo_dish({ dish: o.name }) } : undefined,
            supporting: [
              ...(o.contains.length ? [m.menu_contains({ list: o.contains.join(", ") })] : []),
              ...(o.missing.length ? [m.menu_not_diet({ list: o.missing.join(", ") })] : []),
            ].join(" · "),
            trailing: o.chosen
              ? { text: served ? m.menu_served() : m.menu_your_choice(), tag: true as const, tone: "success" as const }
              : o.suits
                ? guest?.consent
                  ? { text: m.menu_suits(), tag: true as const, tone: "info" as const }
                  : undefined
                : { text: m.menu_not_for_you(), tag: true as const, tone: "error" as const },
            actions: coming && o.suits && !o.chosen && !special.length ? [choose(o.id, o.name)] : [],
          })),
        ];
      }),
    };
  }),
);
export const menuList = view("your menu", menuView);
