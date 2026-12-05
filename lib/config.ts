import type { Coded } from "saastemlycrm-design-system/contracts";
import type { Code } from "./code.ts";
import type { FrontendCode } from "./code-frontend.ts";

export type Config<T> = Coded<T, Code, FrontendCode>;

export type FrontendConfig<T> = Coded<T, FrontendCode>;
