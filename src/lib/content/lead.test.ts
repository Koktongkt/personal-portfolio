import { describe, expect, it } from "vitest";
import { opening, splitLead } from "./lead";

it("separates the opening text from the first heading on", () => {
  expect(splitLead("One\n\nTwo\n\n## More\n\nThree")).toEqual({ lead: "One\n\nTwo", rest: "## More\n\nThree" });
  expect(splitLead("Only this")).toEqual({ lead: "Only this", rest: "" });
  expect(splitLead("## Straight in")).toEqual({ lead: "", rest: "## Straight in" });
  expect(splitLead("Using C# and #hashtags")).toEqual({ lead: "Using C# and #hashtags", rest: "" });
});

describe("opening", () => {
  it("keeps the paragraphs and leaves out headings and pictures", () => {
    expect(opening("## Question\n\n![A desk](desk.webp)\n\nCan agents catch\na bad decision?\n\n## Tried\n\nMore text.")).toBe("Can agents catch a bad decision?\n\nMore text.");
  });

  it("gives plain words, without the formatting", () => {
    expect(opening("I tried **two** [reviewers](https://example.com) and `one` rule_book.")).toBe("I tried two reviewers and one rule_book.");
  });

  it("cuts long text at a word", () => {
    const text = opening("word ".repeat(100));
    expect(text!.length).toBeLessThanOrEqual(280);
    expect(text).toMatch(/ word…$/);
  });

  it("gives nothing when there is no paragraph", () => {
    expect(opening("## Only a heading")).toBeUndefined();
    expect(opening("")).toBeUndefined();
  });
});
