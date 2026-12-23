import { expect, it } from "vitest";
import { buildContent } from "./build";
import { topicItems, workGroups } from "./select";

const { content } = buildContent(new Map(Object.entries({
  "site.md": "---\nheadline: Hi\nmessage: I build\n---",
  "topics/play.md": "---\ntitle: Play\n---",
  "work/b.md": "---\ntitle: B\nsummary: b\norder: 2\ntopic: play\n---",
  "work/a.md": "---\ntitle: A\nsummary: a\norder: 1\ntopic: play\ngroup: agentic AI\n---",
  "work/c.md": "---\ntitle: C\nsummary: c\norder: 3\ngroup: agentic AI\n---",
  "journal/old.md": "---\ntitle: Old\ndate: 2026-01-01\nkind: note\ntopic: play\n---",
  "journal/new.md": "---\ntitle: New\ndate: 2026-02-01\nkind: note\ntopic: play\n---",
})));

it("lists a topic's projects in order, then its entries newest first", () => {
  expect(topicItems(content, "play").map((i) => `${i.type}/${i.item.slug}`)).toEqual(["work/a", "work/b", "journal/new", "journal/old"]);
});

it("groups projects in the order their groups first appear", () => {
  expect(workGroups(content).map((g) => [g.group, g.projects.map((p) => p.slug)])).toEqual([["agentic AI", ["a", "c"]], ["other experiments", ["b"]]]);
});
