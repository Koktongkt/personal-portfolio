import { parseFile } from "./parse";
import { ENTRY_KINDS, type Agent, type Content, type Entry, type Issue, type Link, type Project, type Site, type Topic } from "./types";

const RESERVED = ["work", "journal", "contact", "help"];
const FILE_NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DEFAULT_GROUP = "other experiments";
const SETTINGS = {
  site: ["title", "headline", "message", "email", "links"],
  topic: ["title", "hint", "order", "show", "layout"],
  project: ["title", "summary", "topic", "group", "stack", "picture", "picture-text", "video", "links", "agents", "flow", "order", "show"],
  entry: ["title", "date", "kind", "topic", "show"],
};

/** Reads one file's settings and collects what is wrong with them. */
class Reader {
  constructor(
    private file: string,
    private settings: Record<string, unknown>,
    private issues: Issue[],
  ) {}

  report(message: string) {
    this.issues.push({ file: this.file, message });
  }

  text(name: string): string | undefined {
    const value = this.settings[name];
    if (value === undefined || value === null || value === "") return undefined;
    if (typeof value === "string") return value.trim() || undefined;
    this.report(`"${name}" should be a single line of text.`);
    return undefined;
  }

  needed(name: string, hint = ""): string {
    const value = this.text(name);
    if (value === undefined) this.report(`"${name}" is missing.${hint}`);
    return value ?? "";
  }

  choice<T extends string>(name: string, value: string | undefined, options: readonly T[]): T | undefined {
    if (value === undefined) return undefined;
    const option = options.find((candidate) => candidate === value.toLowerCase());
    if (option) return option;
    this.report(`"${name}" is "${value}". Use ${either(options)}.`);
    return undefined;
  }

  order(): number {
    const value = this.text("order");
    if (value === undefined) return Infinity;
    if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
    this.report(`"order" is "${value}". Use a number.`);
    return Infinity;
  }

  /** The topics this belongs to. Naming a hidden topic is fine; it just does not show there. */
  topics(shown: string[], hidden: string[]): string[] {
    const names = (this.text("topic") ?? "").split(",").map((name) => name.trim()).filter(Boolean);
    return names.flatMap((name) => (hidden.includes(name.toLowerCase()) ? [] : (this.choice("topic", name, shown) ?? [])));
  }

  links(): Link[] {
    const value = this.settings.links;
    if (value === undefined || value === null || value === "") return [];
    if (typeof value !== "object" || Array.isArray(value)) {
      this.report('write each of the "links" on its own line, as Label: address.');
      return [];
    }
    return Object.entries(value).map(([label, address]) => {
      const href = typeof address === "string" ? address.trim() : "";
      if (!/^(https?:\/\/|mailto:)\S+$/.test(href)) this.report(`the link "${label}" is "${href}". Start it with https://`);
      return { label, href };
    });
  }

  list(name: string): unknown[] {
    const value = this.settings[name];
    if (value === undefined || value === null || value === "") return [];
    if (Array.isArray(value)) return value;
    this.report(`write "${name}" as a list, with a dash in front of each one.`);
    return [];
  }

  agents(): Agent[] {
    return this.list("agents").flatMap((item) => {
      const agent = (typeof item === "object" && item !== null ? item : {}) as Record<string, unknown>;
      const { name, role, about } = agent;
      if (typeof name === "string" && name && typeof role === "string" && role) {
        return [{ name, role, about: typeof about === "string" ? about : "" }];
      }
      this.report('every one of the "agents" needs a name and a role.');
      return [];
    });
  }

  spelling(kind: keyof typeof SETTINGS, label: string) {
    for (const name of Object.keys(this.settings)) {
      if (!SETTINGS[kind].includes(name)) this.report(`"${name}" is not a setting for ${label}. Check the spelling.`);
    }
  }
}

function either(options: readonly string[]): string {
  return options.length < 2 ? options.join("") : `${options.slice(0, -1).join(", ")} or ${options[options.length - 1]}`;
}

/** Splits "2026-12-23 21:30" and refuses days and times that do not exist. */
function readDate(value: string): { date: string; time?: string } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?: +([01]\d|2[0-3]):([0-5]\d))?$/.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;
  const made = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (made.getUTCMonth() !== Number(month) - 1 || made.getUTCDate() !== Number(day)) return null;
  return { date: `${year}-${month}-${day}`, time: hour && `${hour}:${minute}` };
}

/** Pictures named inside the text, leaving out ones on other sites. */
function picturesIn(body: string): string[] {
  return Array.from(body.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)/g), (match) => match[1]).filter((source) => !/^(https?:)?\/\//.test(source));
}

const byOrder = <T extends { order: number; title: string }>(a: T, b: T) =>
  a.order === b.order ? a.title.localeCompare(b.title) : a.order < b.order ? -1 : 1;

/**
 * Turns every content file into one typed object, and lists everything KT needs to fix.
 * Pictures are only checked when their names are given.
 */
export function buildContent(files: Map<string, string>, pictures?: Set<string>): { content: Content; issues: Issue[] } {
  const issues: Issue[] = [];
  const names = new Map<string, string>();
  const checkPicture = (reader: Reader, file: string, kind = "picture") => {
    if (pictures && !pictures.has(file.replace(/^\/?pictures\//, ""))) reader.report(`the ${kind} "${file}" is not in public/pictures.`);
  };

  /** Calls `read` for each file in a folder that is shown and can be read. */
  const eachIn = (folder: string, read: (slug: string, reader: Reader, body: string) => void, skip?: (slug: string) => void) => {
    for (const [file, text] of [...files].sort(([a], [b]) => a.localeCompare(b))) {
      if (!file.startsWith(`${folder}/`)) continue;
      if (!file.endsWith(".md")) {
        issues.push({ file, message: /\.[a-z]+$/i.test(file) ? "end the file name with .md instead." : "add .md to the end of the file name." });
        continue;
      }
      const slug = file.slice(folder.length + 1).replace(/\.md$/, "");
      const parsed = parseFile(text);
      if ("error" in parsed) {
        issues.push({ file, message: parsed.error });
        continue;
      }
      const reader = new Reader(file, parsed.settings, issues);
      const show = reader.choice("show", reader.text("show"), ["yes", "no"]);
      if (show === "no") {
        skip?.(slug);
        continue;
      }

      if (!FILE_NAME.test(slug)) {
        const better = slug.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "my-file";
        reader.report(`rename the file using small letters, numbers and dashes, such as ${better}.md.`);
      }
      const other = names.get(slug);
      if (other) reader.report(`"${slug}" is also used by ${other}. Rename one of them.`);
      else names.set(slug, file);
      if (RESERVED.includes(slug)) reader.report(`"${slug}" is already a page on the site. Choose another name.`);

      read(slug, reader, parsed.body);
      if (pictures) picturesIn(parsed.body).forEach((picture) => checkPicture(reader, picture));
    }
  };

  const site: Site = { title: "", headline: "", message: "", links: [] };
  const siteFile = files.get("site.md");
  const parsedSite = siteFile === undefined ? { error: "the file is missing." } : parseFile(siteFile);
  if ("error" in parsedSite) {
    issues.push({ file: "site.md", message: parsedSite.error });
  } else {
    const reader = new Reader("site.md", parsedSite.settings, issues);
    reader.spelling("site", "the site");
    const headline = reader.needed("headline");
    Object.assign(site, { title: reader.text("title") ?? headline, headline, message: reader.needed("message"), email: reader.text("email"), links: reader.links() });
    if (site.email && !/^\S+@\S+\.\S+$/.test(site.email)) reader.report(`"email" is "${site.email}". Write a full email address.`);
  }

  const topics: Topic[] = [];
  const hiddenTopics: string[] = [];
  eachIn("topics", (slug, reader, body) => {
    reader.spelling("topic", "a topic");
    topics.push({
      slug,
      title: reader.needed("title"),
      hint: reader.text("hint"),
      order: reader.order(),
      layout: reader.choice("layout", reader.text("layout"), ["list", "github"]) ?? "list",
      body,
    });
  }, (slug) => hiddenTopics.push(slug));
  const known = topics.map((topic) => topic.slug);

  const entries: Entry[] = [];
  eachIn("journal", (slug, reader, body) => {
    reader.spelling("entry", "a journal entry");
    const title = reader.needed("title");
    const typed = reader.needed("date");
    const when = readDate(typed);
    if (typed && !when) reader.report(`"date" is "${typed}". Write it as 2026-12-23 or 2026-12-23 21:30.`);
    const kind = reader.choice("kind", reader.needed("kind", ` Use ${either(ENTRY_KINDS)}.`) || undefined, ENTRY_KINDS);
    entries.push({ slug, title, date: when?.date ?? "", time: when?.time, kind: kind ?? "note", topics: reader.topics(known, hiddenTopics), body });
  });

  const projects: Project[] = [];
  eachIn("work", (slug, reader, body) => {
    reader.spelling("project", "a project");
    const picture = reader.text("picture");
    if (picture) checkPicture(reader, picture);
    const video = reader.text("video");
    if (video && !picture) reader.report('"video" needs a "picture" too. It shows until the video plays.');
    else if (video && !/\.mp4$/i.test(video)) reader.report(`"video" is "${video}". Use an .mp4 file.`);
    else if (video) checkPicture(reader, video, "video");
    projects.push({
      slug,
      title: reader.needed("title"),
      summary: reader.needed("summary"),
      topics: reader.topics(known, hiddenTopics),
      group: reader.text("group") ?? DEFAULT_GROUP,
      stack: reader.text("stack"),
      picture: picture ? { file: picture, text: reader.needed("picture-text", " Describe the picture for people who cannot see it."), video } : undefined,
      links: reader.links(),
      agents: reader.agents(),
      flow: reader.list("flow").filter((step): step is string => typeof step === "string" && step !== ""),
      order: reader.order(),
      body,
    });
  });

  const moment = (entry: Entry) => `${entry.date} ${entry.time ?? "00:00"}`;
  return {
    content: {
      site,
      topics: topics.sort(byOrder),
      projects: projects.sort(byOrder),
      entries: entries.sort((a, b) => moment(b).localeCompare(moment(a)) || a.title.localeCompare(b.title)),
    },
    issues,
  };
}
