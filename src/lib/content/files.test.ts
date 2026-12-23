import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { buildContent } from "./build";
import { readContentFiles } from "./index";

const template = (name: string, topic: string) =>
  readFileSync(`content/_templates/${name}.md`, "utf8").replace("show: no", "show: yes").replace(/^topic: .*$/m, `topic: ${topic}`);

it("the real content has nothing to fix", () => {
  const { content, issues } = buildContent(readContentFiles(), new Set(readdirSync("public/pictures")));
  expect(issues).toEqual([]);
  expect(content.topics.map((topic) => topic.slug)).toEqual(["agents", "decisions", "play", "github"]);
  expect(content.projects.map((project) => project.slug)).toEqual(["hermes", "tradey-desk", "market-town", "tiny-planet"]);
});

it("the journal drafts stay hidden until they are finished", () => {
  for (const [file, text] of readContentFiles()) if (text.includes("[YOUR ")) expect(text, file).toContain("\nshow: no\n");
});

it("a copied template works as soon as it is shown", () => {
  const files = new Map([
    ["site.md", "---\nheadline: A\nmessage: B\n---"],
    ["topics/new-topic.md", template("topic", "")],
    ["work/new-project.md", template("project", "new-topic")],
    ["journal/new-entry.md", template("journal", "new-topic")],
  ]);
  const { content, issues } = buildContent(files, new Set(["my-project.webp", "another-picture.webp"]));
  expect(issues).toEqual([]);
  expect([content.topics.length, content.projects.length, content.entries.length]).toEqual([1, 1, 1]);
});

it("templates start hidden", () => {
  for (const name of readdirSync("content/_templates")) expect(readFileSync(`content/_templates/${name}`, "utf8"), name).toContain("\nshow: no\n");
});

it("holds no phone number or personal email", () => {
  for (const [file, text] of readContentFiles()) expect(text, file).not.toMatch(/tel:|\+65|@(hotmail|gmail|outlook)\./i);
});

it("copes with a folder that is gone, and passes on files with the wrong ending", () => {
  const root = mkdtempSync(path.join(tmpdir(), "content-"));
  mkdirSync(path.join(root, "work"));
  writeFileSync(path.join(root, "site.md"), "a");
  writeFileSync(path.join(root, "work", "notes.txt"), "b");
  writeFileSync(path.join(root, "work", ".DS_Store"), "c");
  expect([...readContentFiles(root).keys()]).toEqual(["site.md", "work/notes.txt"]);
});
