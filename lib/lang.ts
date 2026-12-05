export type Lang = "en" | "ar";

export const langOf = (req: { locale?: unknown }): { locale: Lang } => ({ locale: req.locale === "ar" ? "ar" : "en" });
