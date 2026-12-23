/** The opening of a text sits beside the picture. Everything from the first heading on sits below it. */
export function splitLead(body: string): { lead: string; rest: string } {
  const start = body.search(/^#{1,6}\s/m);
  if (start === -1) return { lead: body, rest: "" };
  return { lead: body.slice(0, start).trim(), rest: body.slice(start) };
}

const OPENING_LENGTH = 280;

const plain = (text: string) =>
  text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*+|`+/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** The first paragraphs as plain words, short enough for a preview. */
export function opening(body: string): string | undefined {
  const words = body
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter((part) => part && !/^(#{1,6}\s|!\[|```|[-*+>]\s|\d+\.\s)/.test(part))
    .map(plain)
    .join("\n\n");
  if (words.length <= OPENING_LENGTH) return words || undefined;
  return `${words.slice(0, OPENING_LENGTH - 1).replace(/\s+\S*$/, "")}…`;
}
