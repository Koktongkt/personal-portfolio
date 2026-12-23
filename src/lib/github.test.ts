import { afterEach, describe, expect, it, vi } from "vitest";
import { getAllTimeContributions } from "./github";

const reply = (body: unknown, ok = true) => vi.stubGlobal("fetch", vi.fn(async () => ({ ok, json: async () => body })));

afterEach(() => vi.unstubAllGlobals());

describe("getAllTimeContributions", () => {
  it("adds up every year", async () => {
    reply({ total: { "2024": 12, "2025": 300, "2026": 1450 }, contributions: [] });
    expect(await getAllTimeContributions()).toBe(1762);
  });

  it("gives nothing, not zero, when GitHub cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    expect(await getAllTimeContributions()).toBeUndefined();
    reply({}, false);
    expect(await getAllTimeContributions()).toBeUndefined();
  });

  it("gives nothing when the reply is not what was expected", async () => {
    reply({ error: "User not found" });
    expect(await getAllTimeContributions()).toBeUndefined();
  });
});
