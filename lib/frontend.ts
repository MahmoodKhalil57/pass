import { m } from "#i18n/messages.js";
import { configLoader, type FrontendConfig } from "saastemlycrm-design-system/contracts";
import { code, type FrontendCode } from "./code-frontend.ts";

const files = import.meta.glob(
  ["../payloadcms-config-backend/**/*.json", "../payloadcms-config-frontend/**/*.json", "../business-sm/**/*.json"],
  { eager: true, import: "default" },
);

export const load = configLoader(files, code, m);

export default load("payloadcms-config-frontend/config.json").default as FrontendConfig<FrontendCode>;
