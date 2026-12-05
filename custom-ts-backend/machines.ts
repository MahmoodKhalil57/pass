import { machineOf, moveHook, type MoveContext } from "saastemlycrm-design-system/payload";
import { idOf } from "../lib/collections.ts";
import { value } from "../lib/values.ts";
import { lineFactsOf, orderFactsOf, tableFactsOf } from "./facts.ts";

const lineStatus = value("business-sm/lines.json", "lineStatus");
const orderStatus = value("business-sm/orders.json", "orderStatus");
const passStatus = value("business-sm/passes.json", "passStatus");
const tableStatus = value("business-sm/tables.json", "tableStatus");

const checked = ({ doc, req }: MoveContext) => {
  const facts = lineFactsOf(req);
  if (!facts) return false;
  if (!facts.pass) return true;
  if (!facts.pass.confirmed || facts.conflict) return false;
  if (!facts.pass.allergens.length) return true;
  const checker = idOf(doc.checkedBy);
  const cook = idOf(doc.cook);
  return !!checker && !!cook && checker !== cook && doc.checkedVersion === facts.pass.version;
};

export const lineFlow = machineOf(lineStatus, {
  clearToFire: ({ req }) => {
    const facts = lineFactsOf(req);
    return !!facts && facts.available && !facts.conflict && (!facts.pass || facts.pass.confirmed);
  },
  allergenChecked: checked,
  managerApproved: ({ doc }) => !!idOf(doc.approvedBy),
});
export const orderFlow = machineOf(orderStatus, {
  nothingPending: ({ req }) => !!orderFactsOf(req)?.every((s) => s === "Served" || s === "Void"),
  paidInFull: ({ doc }) => Number(doc.paid) > 0 && Number(doc.paid) >= Number(doc.total),
  everyLineVoid: ({ req }) => !!orderFactsOf(req)?.every((s) => s === "Void"),
});
export const passFlow = machineOf(passStatus, {
  guestConfirmed: ({ doc, req }) => !!req.user && idOf(doc.guest) === req.user.id,
});
export const tableFlow = machineOf(tableStatus, { orderSettled: ({ req }) => tableFactsOf(req) === 0 });

export const lineStatusMove = moveHook(lineFlow, "status");
export const orderStatusMove = moveHook(orderFlow, "status");
export const passStatusMove = moveHook(passFlow, "status");
export const tableStatusMove = moveHook(tableFlow, "status");
