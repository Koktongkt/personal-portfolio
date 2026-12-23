import { expect, it } from "vitest";
import { when } from "./when";

it("shows dates as typed and marks them as Singapore time", () => {
  expect(when({ date: "2026-12-23", time: "21:30" })).toMatchObject({ text: "2026-12-23 21:30", iso: "2026-12-23T21:30+08:00" });
  expect(when({ date: "2026-12-23" })).toMatchObject({ text: "2026-12-23", iso: "2026-12-23" });
});

it("spells dates out for the reader view", () => {
  expect(when({ date: "2026-12-23", time: "21:30" }).long).toBe("23 December 2026, 9:30 pm");
  expect(when({ date: "2026-01-03", time: "00:05" }).long).toBe("3 January 2026, 12:05 am");
  expect(when({ date: "2026-01-03", time: "12:00" }).long).toBe("3 January 2026, 12:00 pm");
  expect(when({ date: "2026-12-23" }).long).toBe("23 December 2026");
});
