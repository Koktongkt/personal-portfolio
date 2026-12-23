/** The opening of a text sits beside the picture. Everything from the first heading on sits below it. */
export function splitLead(body: string): { lead: string; rest: string } {
  const start = body.search(/^#{1,6}\s/m);
  if (start === -1) return { lead: body, rest: "" };
  return { lead: body.slice(0, start).trim(), rest: body.slice(start) };
}
