import { describe, expect, it } from "vitest";
import { parseFile } from "./parse";

const text = "---\ntitle: Hello\ndate: 2026-12-23 21:30\nshow: no\n---\n\n## Question\n\nWhy?\n";

describe("parseFile", () => {
  it("splits settings from the body and keeps values exactly as typed", () => {
    expect(parseFile(text)).toEqual({
      settings: { title: "Hello", date: "2026-12-23 21:30", show: "no" },
      body: "## Question\n\nWhy?",
    });
  });

  it("reads files saved on Windows or with a byte-order mark the same way", () => {
    expect(parseFile("\uFEFF" + text.replaceAll("\n", "\r\n"))).toEqual(parseFile(text));
  });

  it("allows an empty settings block and an empty body", () => {
    expect(parseFile("---\n---")).toEqual({ settings: {}, body: "" });
  });

  it("does not mistake a line of dashes in the body for settings", () => {
    expect(parseFile("---\ntitle: A\n---\nOne\n\n---\n\nTwo")).toEqual({ settings: { title: "A" }, body: "One\n\n---\n\nTwo" });
  });

  it("explains a missing settings block", () => {
    expect(parseFile("title: Hello")).toEqual({ error: expect.stringContaining("start with ---") });
    expect(parseFile("---\ntitle: Hello\n")).toEqual({ error: expect.stringContaining("second ---") });
  });

  it("gives the line of a setting it cannot read, counted from the top of the file", () => {
    expect(parseFile("---\ntitle: Agents: a story\n---\n")).toEqual({ error: expect.stringMatching(/line 2.*quotes/i) });
  });
});
