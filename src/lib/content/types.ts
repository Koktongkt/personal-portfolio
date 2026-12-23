export type Link = { label: string; href: string };
export type Agent = { name: string; role: string; about: string };
/** `video` plays in place of the picture once it is ready. */
export type Picture = { file: string; text: string; video?: string };

export type Site = {
  /** Shown in the browser tab and search results. */
  title: string;
  headline: string;
  message: string;
  email?: string;
  links: Link[];
};

export type Topic = {
  slug: string;
  title: string;
  hint?: string;
  order: number;
  layout: "list" | "github";
  body: string;
};

export type Project = {
  slug: string;
  title: string;
  summary: string;
  topics: string[];
  group: string;
  stack?: string;
  picture?: Picture;
  links: Link[];
  agents: Agent[];
  flow: string[];
  order: number;
  body: string;
};

export const ENTRY_KINDS = ["note", "finding", "research"] as const;

export type Entry = {
  slug: string;
  title: string;
  /** 2026-12-23, as typed. */
  date: string;
  /** 21:30, when the file gives a time. */
  time?: string;
  kind: (typeof ENTRY_KINDS)[number];
  topics: string[];
  body: string;
};

export type Content = { site: Site; topics: Topic[]; projects: Project[]; entries: Entry[] };

/** Something for KT to fix, worded so the message alone is enough. */
export type Issue = { file: string; message: string };
