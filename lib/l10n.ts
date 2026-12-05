import { helper } from "saastemlycrm-design-system/contracts";

export const locales = helper(() => ({
  locales: [
    { code: "en", label: "English" },
    { code: "ar", label: "العربية", rtl: true },
  ],
  defaultLocale: "en",
  fallback: true,
}));
