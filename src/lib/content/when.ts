import type { Entry } from "./types";

export type Moment = { text: string; long: string; iso: string };

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const clock = (time: string) => {
  const [hour, minute] = time.split(":");
  return `${Number(hour) % 12 || 12}:${minute} ${Number(hour) < 12 ? "am" : "pm"}`;
};

/** An entry's date as typed, spelled out, and as the same moment for browsers and search engines. Dates are in Singapore time. */
export function when({ date, time }: Pick<Entry, "date" | "time">): Moment {
  const long = day.format(new Date(date));
  return time ? { text: `${date} ${time}`, long: `${long}, ${clock(time)}`, iso: `${date}T${time}+08:00` } : { text: date, long, iso: date };
}
