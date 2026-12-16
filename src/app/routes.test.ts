import { describe, expect, it } from "vitest";
import { tabs } from "./routes";

describe("tabs", () => {
  it("shows the two required labels", () => {
    expect(tabs.map((tab) => tab.label)).toEqual(["الرئيسية", "المصاريف"]);
  });

  it("gives each tab its own path", () => {
    expect(new Set(tabs.map((tab) => tab.path)).size).toBe(tabs.length);
  });
});
