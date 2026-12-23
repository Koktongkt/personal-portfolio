import { describe, expect, it } from "vitest";
import { buildContent } from "./build";

const site = '---\nheadline: Hi\nmessage: I build\n---';
const topic = (more = "") => `---\ntitle: Decisions\n${more}---`;
const project = (more = "", title = "Desk") => `---\ntitle: ${title}\nsummary: A desk\n${more}---\nBody`;
const entry = (more = "", date = "2026-12-23 21:30") => `---\ntitle: Note\ndate: ${date}\nkind: note\n${more}---\nBody`;
const build = (files: Record<string, string>, pictures?: string[]) =>
  buildContent(new Map(Object.entries({ "site.md": site, "topics/decisions.md": topic(), "topics/agents.md": topic(), ...files })), pictures && new Set(pictures));
const messages = (files: Record<string, string>, pictures?: string[]) => build(files, pictures).issues.map((i) => `${i.file}: ${i.message}`);

describe("valid files", () => {
  it("has no issues and fills in defaults", () => {
    const { content, issues } = build({ "work/desk.md": project("topic: decisions, agents\n"), "journal/note.md": entry() });
    expect(issues).toEqual([]);
    expect(content.projects[0]).toMatchObject({ slug: "desk", topics: ["decisions", "agents"], group: "other experiments", links: [], agents: [], flow: [], body: "Body" });
    expect(content.entries[0]).toMatchObject({ slug: "note", date: "2026-12-23", time: "21:30", kind: "note", topics: [] });
    expect(content.topics[0]).toMatchObject({ layout: "list" });
  });

  it("uses the site title when there is one, and the headline otherwise", () => {
    expect(build({}).content.site.title).toBe("Hi");
    expect(build({ "site.md": site.replace("headline", "title: KT personal portfolio\nheadline") }).content.site.title).toBe("KT personal portfolio");
  });

  it("leaves hidden files out, and does not check half-filled ones", () => {
    const { content, issues } = build({ "work/draft.md": "---\ntitle:\nshow: no\n---", "journal/draft.md": "---\nkind: idea\nshow: no\n---" });
    expect(issues).toEqual([]);
    expect(content.projects).toEqual([]);
    expect(content.entries).toEqual([]);
  });

  it("lets a topic be hidden while projects still name it", () => {
    const { content, issues } = build({ "topics/play.md": topic("show: no\n"), "work/desk.md": project("topic: play, agents\n") });
    expect(issues).toEqual([]);
    expect(content.topics.map((t) => t.slug)).toEqual(["agents", "decisions"]);
    expect(content.projects[0].topics).toEqual(["agents"]);
  });

  it("does not mind capital letters in choices", () => {
    const { content, issues } = build({ "journal/n.md": entry("topic: Agents\nshow: Yes\n").replace("kind: note", "kind: Finding"), "work/desk.md": project("show: NO\n") });
    expect(issues).toEqual([]);
    expect(content.entries[0]).toMatchObject({ kind: "finding", topics: ["agents"] });
    expect(content.projects).toEqual([]);
  });

  it("orders projects by order then title, with unordered ones last", () => {
    const { content } = build({ "work/c.md": project("", "Zed"), "work/b.md": project("", "Alpha"), "work/a.md": project("order: 2\n", "Two"), "work/d.md": project("order: 1\n", "One") });
    expect(content.projects.map((p) => p.title)).toEqual(["One", "Two", "Alpha", "Zed"]);
  });

  it("puts the newest entry first and counts a missing time as midnight", () => {
    const { content } = build({ "journal/a.md": entry("", "2026-12-20"), "journal/b.md": entry("", "2026-12-20 08:00"), "journal/c.md": entry("", "2026-12-21") });
    expect(content.entries.map((e) => e.slug)).toEqual(["c", "b", "a"]);
    expect(content.entries[0].time).toBeUndefined();
  });

  it("reads links, a picture, agents and a flow", () => {
    const { content, issues } = build({ "work/desk.md": project("picture: desk.webp\npicture-text: A desk\nlinks:\n  Open it: https://example.com\nagents:\n  - name: cody\n    role: Engineer\n    about: Builds\nflow:\n  - idea\n  - result\n") }, ["desk.webp"]);
    expect(issues).toEqual([]);
    expect(content.projects[0]).toMatchObject({
      picture: { file: "desk.webp", text: "A desk" },
      links: [{ label: "Open it", href: "https://example.com" }],
      agents: [{ name: "cody", role: "Engineer", about: "Builds" }],
      flow: ["idea", "result"],
    });
  });
});

it("reads a video that goes with a picture", () => {
  const { content, issues } = build({ "work/desk.md": project("picture: desk.webp\npicture-text: A desk\nvideo: desk.mp4\n") }, ["desk.webp", "desk.mp4"]);
  expect(issues).toEqual([]);
  expect(content.projects[0].picture).toEqual({ file: "desk.webp", text: "A desk", video: "desk.mp4" });
});

describe("mistakes", () => {
  it.each([
    ["a missing title", { "work/desk.md": "---\nsummary: A\n---" }, 'work/desk.md: "title" is missing.'],
    ["a missing summary", { "work/desk.md": "---\ntitle: A\n---" }, 'work/desk.md: "summary" is missing.'],
    ["a missing date", { "journal/n.md": "---\ntitle: A\nkind: note\n---" }, 'journal/n.md: "date" is missing.'],
    ["a missing kind", { "journal/n.md": "---\ntitle: A\ndate: 2026-12-23\n---" }, 'journal/n.md: "kind" is missing. Use note, finding or research.'],
    ["an unknown kind", { "journal/n.md": "---\ntitle: A\ndate: 2026-12-23\nkind: idea\n---" }, 'journal/n.md: "kind" is "idea". Use note, finding or research.'],
    ["an unknown topic", { "work/desk.md": project("topic: desicions\n") }, 'work/desk.md: "topic" is "desicions". Use agents or decisions.'],
    ["an unclear show", { "work/desk.md": project("show: maybe\n") }, 'work/desk.md: "show" is "maybe". Use yes or no.'],
    ["an order that is not a number", { "work/desk.md": project("order: first\n") }, 'work/desk.md: "order" is "first". Use a number.'],
    ["a misspelt setting", { "work/desk.md": project("topc: decisions\n") }, 'work/desk.md: "topc" is not a setting for a project. Check the spelling.'],
    ["a video without a picture", { "work/desk.md": project("video: desk.mp4\n") }, 'work/desk.md: "video" needs a "picture" too. It shows until the video plays.'],
    ["a video that will not play everywhere", { "work/desk.md": project("picture: a.webp\npicture-text: A\nvideo: desk.mov\n") }, 'work/desk.md: "video" is "desk.mov". Use an .mp4 file.'],
    ["an undescribed picture", { "work/desk.md": project("picture: a.webp\n") }, 'work/desk.md: "picture-text" is missing. Describe the picture for people who cannot see it.'],
    ["a bad link", { "work/desk.md": project("links:\n  Open: example.com\n") }, 'work/desk.md: the link "Open" is "example.com". Start it with https://'],
    ["a bad file name", { "work/My Desk.md": project() }, "work/My Desk.md: rename the file using small letters, numbers and dashes, such as my-desk.md."],
    ["a file without .md", { "journal/my-entry": entry() }, "journal/my-entry: add .md to the end of the file name."],
    ["a file of another kind", { "journal/my-entry.txt": entry() }, "journal/my-entry.txt: end the file name with .md instead."],
    ["a reserved topic name", { "topics/work.md": topic() }, 'topics/work.md: "work" is already a page on the site. Choose another name.'],
    ["two things with one name", { "work/note.md": project(), "journal/note.md": entry() }, 'work/note.md: "note" is also used by journal/note.md. Rename one of them.'],
    ["a file that cannot be read", { "journal/n.md": "hello" }, "journal/n.md: the file has to start with --- on its own line, above the settings."],
  ])("names the file and the fix for %s", (_, files, message) => {
    expect(messages(files as unknown as Record<string, string>)).toEqual([message]);
  });

  it.each(["2026-13-40", "23/12/2026", "2026-02-30", "2026-12-23 25:00", "2026-12-23 9pm"])("rejects the date %s", (date) => {
    expect(messages({ "journal/n.md": entry("", date) })).toEqual([`journal/n.md: "date" is "${date}". Write it as 2026-12-23 or 2026-12-23 21:30.`]);
  });

  it("finds missing pictures, in the settings and in the text", () => {
    const file = project("picture: gone.webp\npicture-text: A\n").replace("Body", "![x](also-gone.webp) ![y](here.webp) ![z](https://example.com/z.png)");
    expect(messages({ "work/desk.md": file }, ["here.webp"])).toEqual([
      'work/desk.md: the picture "gone.webp" is not in public/pictures.',
      'work/desk.md: the picture "also-gone.webp" is not in public/pictures.',
    ]);
  });

  it("finds a missing video", () => {
    expect(messages({ "work/desk.md": project("picture: a.webp\npicture-text: A\nvideo: gone.mp4\n") }, ["a.webp"])).toEqual(['work/desk.md: the video "gone.mp4" is not in public/pictures.']);
  });

  it("reports every mistake at once, and a missing site file", () => {
    const { issues } = buildContent(new Map([["work/desk.md", "---\n---"]]));
    expect(issues.map((i) => i.file)).toEqual(["site.md", "work/desk.md", "work/desk.md"]);
  });
});
