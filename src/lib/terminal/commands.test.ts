import { describe, expect, it } from "vitest";
import { buildContent } from "@/lib/content/build";
import { backFrom, commandFor, complete, promptPath, run } from "./commands";
import { buildTree } from "./tree";

const topic = (title: string, order: number) => `---\ntitle: ${title}\norder: ${order}\n---`;
const { content, issues } = buildContent(new Map(Object.entries({
  "site.md": "---\nheadline: Hi\nmessage: I build\n---",
  "topics/agents.md": topic("Agents", 1),
  "topics/decisions.md": topic("Decisions", 2),
  "topics/play.md": topic("Play", 3),
  "topics/github.md": "---\ntitle: GitHub\norder: 4\nlayout: github\n---",
  "work/tradey-desk.md": "---\ntitle: Tradey Desk\nsummary: A desk\ntopic: decisions\norder: 1\n---",
  "work/market-town.md": "---\ntitle: Market Town\nsummary: A town\ntopic: play\norder: 2\n---",
  "journal/bad-calls.md": "---\ntitle: Bad calls\ndate: 2026-12-23\nkind: note\ntopic: decisions\n---",
})));
const tree = buildTree(content);
const go = (text: string, here = "/", from: string | null = null) => run(tree, here, from, text);

it("has valid test content", () => expect(issues).toEqual([]));

describe("run", () => {
  it.each([
    ["cd decisions", "/decisions"], ["decisions", "/decisions"], ["CD  Decisions/", "/decisions"], ["cd work/tradey-desk", "/work/tradey-desk"],
    ["cd ~/work", "/work"], ["cd /work", "/work"], ["work", "/work"], ["contact", "/contact"], ["help", "/help"], ["cd", "/"], ["cd ~", "/"], ["home", "/"], ["ls", "/"], ["cd ..", "/"],
    ["cat bad-calls", "/journal/bad-calls"], ["cat bad-calls.md", "/journal/bad-calls"], ["cat journal/bad-calls.md", "/journal/bad-calls"], ["open tradey-desk", "/work/tradey-desk"],
  ])("%s from home goes to %s", (text, href) => expect(go(text)).toEqual({ go: href }));

  it.each([
    ["cat work", "work is a folder. Use cd work."], ["cd nope", "not found: nope"], ["cat", "cat: add a name"], ["sudo", "command not found: sudo. Type help."],
    ["rm -rf /", "command not found: rm. Type help."], ["cd constructor", "not found: constructor"], ["__proto__", "command not found: __proto__. Type help."],
  ])("%s explains itself", (text, error) => expect(go(text)).toEqual({ error }));

  it("calls the bot and sends it back", () => {
    expect(go("bot")).toEqual({ bot: "come" });
    expect(go("Bot on", "/work")).toEqual({ bot: "come" });
    expect(go("bot home")).toEqual({ bot: "home" });
    expect(go("bot off")).toEqual({ bot: "off" });
    expect(go("bot dance")).toEqual({ error: "bot: use bot, bot home or bot off" });
    expect(complete(tree, "/", "bo")).toBe("bot");
  });

  it("ignores blank text", () => expect(go("   ")).toBeNull());

  it("moves relative to where it is", () => {
    expect(go("cd ../market-town", "/work/tradey-desk")).toEqual({ go: "/work/market-town" });
    expect(go("cd market-town", "/work")).toEqual({ go: "/work/market-town" });
    expect(go("cat ../journal/bad-calls.md", "/work")).toEqual({ go: "/journal/bad-calls" });
    expect(go("cd ../..", "/work/tradey-desk")).toEqual({ go: "/" });
  });

  it("goes back to the folder the visitor came from, if that folder lists the item", () => {
    expect(go("cd ..", "/work/tradey-desk")).toEqual({ go: "/work" });
    expect(go("cd ..", "/work/tradey-desk", "/decisions")).toEqual({ go: "/decisions" });
    expect(go("cd ..", "/work/tradey-desk", "/play")).toEqual({ go: "/work" });
    expect(go("cd ..", "/journal/bad-calls")).toEqual({ go: "/journal" });
  });

  it("lists the folder it is in", () => {
    expect(go("ls", "/work")).toEqual({ go: "/work" });
    expect(go("ls", "/work/tradey-desk")).toEqual({ go: "/work" });
  });

  it("still works on an address that does not exist", () => {
    expect(go("cd ..", "/nowhere")).toEqual({ go: "/" });
    expect(go("cd work", "/nowhere")).toEqual({ go: "/work" });
    expect(go("ls", "/nowhere")).toEqual({ go: "/" });
  });
});

describe("prompt", () => {
  it.each([["/", "~"], ["/work", "~/work"], ["/work/tradey-desk", "~/work/tradey-desk"], ["/journal/bad-calls", "~/journal"], ["/help", "~"], ["/nowhere", "~"]])(
    "%s shows as %s", (href, path) => expect(promptPath(tree, href)).toBe(path));
});

describe("complete", () => {
  it("offers what is nearby first", () => {
    expect(complete(tree, "/journal", "cat b")).toBe("cat bad-calls.md");
    expect(complete(tree, "/", "cd d")).toBe("cd decisions");
    expect(complete(tree, "/decisions", "cd t")).toBe("cd tradey-desk");
    expect(complete(tree, "/work/tradey-desk", "cd ../m")).toBe("cd ../market-town");
    expect(complete(tree, "/", "he")).toBe("help");
  });
  it("offers nothing when nothing fits, or the command is finished", () => {
    expect(complete(tree, "/", "cd zz")).toBeNull();
    expect(complete(tree, "/", "help")).toBeNull();
    expect(complete(tree, "/", "")).toBeNull();
  });
});

describe("commandFor", () => {
  const places = [...Object.keys(tree.places)];
  it("always types a command that really goes there", () => {
    for (const here of places) for (const target of places) for (const from of [null, "/decisions", "/play"]) {
      if (here === target) continue;
      const text = commandFor(tree, here, target, from);
      expect({ here, target, from, text, result: run(tree, here, from, text) }).toEqual({ here, target, from, text, result: { go: target } });
    }
  });
  it("uses the short, natural command", () => {
    expect(commandFor(tree, "/", "/decisions", null)).toBe("cd decisions");
    expect(commandFor(tree, "/decisions", "/work/tradey-desk", null)).toBe("cd tradey-desk");
    expect(commandFor(tree, "/work/tradey-desk", "/work", null)).toBe("cd ..");
    expect(commandFor(tree, "/work/tradey-desk", "/work/market-town", null)).toBe("cd ../market-town");
    expect(commandFor(tree, "/journal", "/journal/bad-calls", null)).toBe("cat bad-calls.md");
    expect(commandFor(tree, "/play", "/journal", null)).toBe("cd ~/journal");
    expect(commandFor(tree, "/nowhere", "/", null)).toBe("cd ~");
    expect(commandFor(tree, "/", "/help", null)).toBe("help");
  });
});

it("knows the way back", () => expect(backFrom(tree, "/decisions", null)).toBe("/"));
