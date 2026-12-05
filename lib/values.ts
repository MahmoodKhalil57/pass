import { m } from "#i18n/messages.js";
import { configLoader, registry } from "saastemlycrm-design-system/contracts";
import type { ConfigValues } from "../node_modules/.cache/test-runner/config-types.ts";

const lib = import.meta.glob<object>(
  ["./*.ts", "!./code.ts", "!./code-frontend.ts", "!./backend.ts", "!./frontend.ts", "!./values.ts", "!./config.ts"],
  { eager: true },
);

const files = import.meta.glob(
  ["../payloadcms-config-backend/**/*.json", "../payloadcms-config-frontend/**/*.json", "../business-sm/**/*.json"],
  { eager: true, import: "default" },
);

const load = configLoader(
  files,
  registry(Object.fromEntries(Object.entries(lib).map(([file, mod]) => [`lib.${file.slice(2, -3)}`, mod]))),
  m,
);

export const value = <F extends keyof ConfigValues, N extends keyof ConfigValues[F] & string>(
  file: F,
  name: N,
): ConfigValues[F][N] => load.value(file, name) as ConfigValues[F][N];
