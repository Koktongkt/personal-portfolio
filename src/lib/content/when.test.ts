import { expect, it } from "vitest";
import { when } from "./when";

it("shows dates as typed and marks them as Singapore time", () => {
  expect(when({ date: "2026-12-23", time: "21:30" })).toEqual({ text: "2026-12-23 21:30", iso: "2026-12-23T21:30+08:00" });
  expect(when({ date: "2026-12-23" })).toEqual({ text: "2026-12-23", iso: "2026-12-23" });
});
