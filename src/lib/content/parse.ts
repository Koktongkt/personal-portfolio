import { isMap, parseDocument } from "yaml";

export type ParsedFile = { settings: Record<string, unknown>; body: string };

/** Splits a content file into the settings between the --- lines and the text below them. */
export function parseFile(text: string): ParsedFile | { error: string } {
  const lines = text.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/);
  if (lines[0].trim() !== "---") {
    return { error: "the file has to start with --- on its own line, above the settings." };
  }
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === "---");
  if (end === -1) return { error: "add a second --- line below the settings." };

  // "failsafe" keeps every value as the text that was typed, so dates, yes and no arrive unchanged.
  const document = parseDocument(lines.slice(1, end).join("\n"), { schema: "failsafe" });
  const problem = document.errors[0];
  if (problem) {
    const line = (problem.linePos?.[0].line ?? 1) + 1;
    return { error: `line ${line} cannot be read. If the text contains a colon, put quotes around it.` };
  }
  if (document.contents !== null && !isMap(document.contents)) {
    return { error: "write the settings as name: value, one on each line." };
  }
  return {
    settings: (document.toJS() as Record<string, unknown> | null) ?? {},
    body: lines.slice(end + 1).join("\n").trim(),
  };
}
