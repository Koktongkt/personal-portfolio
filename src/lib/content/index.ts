import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { buildContent } from "./build";
import type { Content } from "./types";

const ROOT = path.join(process.cwd(), "content");
const FOLDERS = ["topics", "work", "journal"];

/** Every content file by its path inside content/, such as "work/tradey-desk.md". Templates are left out. */
export function readContentFiles(root = ROOT): Map<string, string> {
  const names = FOLDERS.flatMap((folder) => {
    // Git does not keep empty folders, so deleting the last entry also removes its folder.
    if (!existsSync(path.join(root, folder))) return [];
    return readdirSync(path.join(root, folder), { withFileTypes: true })
      .filter((file) => file.isFile() && !file.name.startsWith("."))
      .map((file) => `${folder}/${file.name}`);
  });
  if (existsSync(path.join(root, "site.md"))) names.unshift("site.md");
  return new Map(names.map((name) => [name, readFileSync(path.join(root, name), "utf8")]));
}

let saved: Content | undefined;

/** The site's content. Refuses to continue when a file has a mistake, so a broken page is never released. */
export function getContent(): Content {
  if (saved && process.env.NODE_ENV === "production") return saved;
  const { content, issues } = buildContent(readContentFiles());
  if (issues.length > 0) {
    throw new Error(`Content needs fixing:\n${issues.map((issue) => `content/${issue.file}: ${issue.message}`).join("\n")}`);
  }
  saved = content;
  return content;
}
