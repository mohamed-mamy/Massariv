/**
 * Provisional HashRouter paths.
 * Section 7.1 requires HashRouter and two tabs, and does not name the paths.
 * These strings are wiring only. They are not a product decision.
 */
export const homePath = "/";
export const expensesPath = "/expenses";

export const tabs = [
  { path: homePath, label: "الرئيسية", end: true },
  { path: expensesPath, label: "المصاريف", end: false },
] as const;
