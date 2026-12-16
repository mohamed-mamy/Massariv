import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Assumption, section 12 decision 1: Capacitor, not a PWA.
 * appName and appId are provisional project identifiers.
 * Section 12 decision 5 (the app name and icon) is still open.
 * The installed Capacitor release is the one npm resolved.
 * It is not a choice of «إصدار Capacitor المعتمد» from sections 6 and 7.1.
 */
const config: CapacitorConfig = {
  appId: "app.massariv.local",
  appName: "Massariv",
  webDir: "dist",
};

export default config;
