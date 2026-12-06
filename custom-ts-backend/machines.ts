import { machineOf, moveHook } from "saastemlycrm-design-system/payload";
import { value } from "../lib/values.ts";
import { doorsOpen, eventReady } from "./facts.ts";

const eventStatus = value("business-sm/events.json", "eventStatus");
const rsvpStatus = value("business-sm/guests.json", "rsvpStatus");
const arrivalStatus = value("business-sm/guests.json", "arrivalStatus");
const changeStatus = value("business-sm/changes.json", "changeStatus");

export const eventFlow = machineOf(eventStatus, { readyToLock: ({ req }) => eventReady(req) });
export const rsvpFlow = machineOf(rsvpStatus, {});
export const arrivalFlow = machineOf(arrivalStatus, {
  doorsOpen: ({ doc, req }) => doorsOpen(req) && doc.rsvp === "Attending",
});
export const changeFlow = machineOf(changeStatus, {});

export const eventStatusMove = moveHook(eventFlow, "status");
export const rsvpMove = moveHook(rsvpFlow, "rsvp");
export const arrivalMove = moveHook(arrivalFlow, "arrival");
export const changeMove = moveHook(changeFlow, "status");
