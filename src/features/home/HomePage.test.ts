import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { todayLocal } from "../../lib/dates";
import { ExpenseFormSheet } from "../expense-form/ExpenseFormSheet";
import { HomePage, RegisterButton } from "./HomePage";

describe("home screen", () => {
  it("shows both totals as zero and the register button", () => {
    const home = renderToStaticMarkup(createElement(HomePage));
    const button = renderToStaticMarkup(createElement(RegisterButton));

    expect(home).toContain("مجموع مصاريف اليوم");
    expect(home).toContain("مجموع مصاريف الشهر الحالي");
    expect(home).toContain(">0<");
    expect(home).toContain("أوقية");
    expect(home).not.toContain("تم الحفظ");
    expect(home).toContain("النسخ الاحتياطي");
    expect(button).toContain("تسجيل مصروف");
  });

});

describe("expense form", () => {
  const openedAt = new Date(2026, 11, 16, 9, 0, 0);

  it("starts a new expense with today's date and empty text fields", () => {
    const html = renderToStaticMarkup(
      createElement(ExpenseFormSheet, {
        session: { mode: "add", openedAt },
        onDismiss: () => undefined,
        onSubmit: () => undefined,
      }),
    );

    expect(html).toContain("الوصف");
    expect(html).toContain("المبلغ");
    expect(html).toContain("التاريخ");
    expect(html).toContain(`value="${todayLocal(openedAt)}"`);
    expect(html).toContain('inputMode="numeric"');
    expect(html).toContain("تسجيل مصروف");
  });
});
