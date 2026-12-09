import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import RootLayout, { metadata } from "./layout";

describe("RootLayout", () => {
  it("exports Krisis metadata and renders html shell", () => {
    expect(metadata.title).toContain("Krisis");
    const html = renderToStaticMarkup(
      <RootLayout>
        <div>Child</div>
      </RootLayout>
    );
    expect(html).toContain('lang="en"');
    expect(html).toContain("Child");
  });
});
