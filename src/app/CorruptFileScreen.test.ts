import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CorruptFileScreen } from "./CorruptFileScreen";

describe("corrupt file screen", () => {
  it("blocks the app and offers import", () => {
    const html = renderToStaticMarkup(createElement(CorruptFileScreen));
    expect(html).toContain('data-screen="corrupt-file"');
    expect(html).toContain('data-action="import-backup"');
  });
});
