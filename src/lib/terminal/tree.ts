import { topicItems } from "@/lib/content/select";
import type { Content } from "@/lib/content/types";

export type Place = { name: string; href: string; kind: "folder" | "file"; parent: string | null };

/** Everywhere the prompt can go. Plain data, so the server can hand it to the browser. */
export type Tree = {
  places: Record<string, Place>;
  /** What each folder lists, in the order shown. */
  children: Record<string, string[]>;
};

export function buildTree(content: Content): Tree {
  const places: Tree["places"] = { "/": { name: "~", href: "/", kind: "folder", parent: null } };
  const add = (name: string, parent: string, kind: Place["kind"] = "folder") => {
    const href = `${parent === "/" ? "" : parent}/${name}`;
    places[href] = { name, href, kind, parent };
    return href;
  };

  const children: Tree["children"] = {
    "/": content.topics.map((topic) => add(topic.slug, "/")),
    [add("work", "/")]: content.projects.map((project) => `/work/${project.slug}`),
    [add("journal", "/")]: content.entries.map((entry) => `/journal/${entry.slug}`),
  };
  add("contact", "/");
  add("help", "/");
  content.projects.forEach((project) => add(project.slug, "/work"));
  content.entries.forEach((entry) => add(entry.slug, "/journal", "file"));
  for (const topic of content.topics) {
    children[`/${topic.slug}`] = topicItems(content, topic.slug).map(({ type, item }) => `/${type}/${item.slug}`);
  }
  return { places, children };
}
