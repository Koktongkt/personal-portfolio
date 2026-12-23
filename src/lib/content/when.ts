import type { Entry } from "./types";

/** An entry's date as typed, and the same moment for browsers and search engines. Dates are in Singapore time. */
export function when({ date, time }: Pick<Entry, "date" | "time">): { text: string; iso: string } {
  return time ? { text: `${date} ${time}`, iso: `${date}T${time}+08:00` } : { text: date, iso: date };
}
