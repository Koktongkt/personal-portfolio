import { describe, expect, it } from "vitest";
import type { Entry, Project } from "@/lib/content/types";
import { entryRow, projectRow } from "./rows";

const project: Project = { slug: "desk", title: "Desk", summary: "A desk", topics: [], group: "", links: [], agents: [], flow: [], order: 1, body: "It trades on paper." };
const picture = { file: "desk.webp", text: "A desk", video: "desk.mp4" };
const agents = [{ name: "cody", role: "builds", about: "Writes code" }];

describe("previews", () => {
  it("shows a project's picture before anything else", () => {
    expect(projectRow({ ...project, picture, agents, stack: "Python" }).preview).toEqual({ picture, note: "Python" });
  });

  it("shows the agents when there is no picture, then the opening text", () => {
    expect(projectRow({ ...project, agents }).preview).toEqual({ agents });
    expect(projectRow(project).preview).toEqual({ text: "It trades on paper." });
  });

  it("shows how a journal entry opens", () => {
    const entry: Entry = { slug: "a", title: "A", date: "2026-12-23", kind: "finding", topics: [], body: "## Question\n\nDoes it work?" };
    expect(entryRow(entry).preview).toEqual({ text: "Does it work?", note: "finding" });
  });

  it("shows nothing for an empty item", () => {
    expect(projectRow({ ...project, body: "" }).preview).toBeUndefined();
  });
});
