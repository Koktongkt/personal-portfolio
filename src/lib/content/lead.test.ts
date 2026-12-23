import { expect, it } from "vitest";
import { splitLead } from "./lead";

it("separates the opening text from the first heading on", () => {
  expect(splitLead("One\n\nTwo\n\n## More\n\nThree")).toEqual({ lead: "One\n\nTwo", rest: "## More\n\nThree" });
  expect(splitLead("Only this")).toEqual({ lead: "Only this", rest: "" });
  expect(splitLead("## Straight in")).toEqual({ lead: "", rest: "## Straight in" });
  expect(splitLead("Using C# and #hashtags")).toEqual({ lead: "Using C# and #hashtags", rest: "" });
});
