import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ExpensesPage } from "./ExpensesPage";

describe("expenses page", () => {
  it("shows the current-period summary and the exact empty sentence", () => {
    const html = renderToStaticMarkup(createElement(ExpensesPage));
    expect(html).toContain("من تاريخ");
    expect(html).toContain("إلى تاريخ");
    expect(html).toContain("إعادة الضبط");
    expect(html).toContain("عدد المصاريف");
    expect(html).toContain("مجموع التكلفة");
    expect(html).toContain("لا توجد مصاريف في هذه الفترة");
  });
});
