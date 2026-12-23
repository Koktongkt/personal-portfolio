import { describe, expect, it } from "vitest";
import { call, enter, hopHeight, leave, notice, poke, SLEEP_AFTER, step, type Bot, type World } from "./mind";

const world: World = { min: 40, max: 1000, random: () => 0.5 };
const resting: Bot = { x: 500, dir: 1, mode: "idle", left: 1000, target: 500, quiet: 0, pokes: 0 };
/** Runs the bot for a while, as the page would. */
const live = (bot: Bot, ms: number, where = world) => {
  let now = bot;
  for (let gone = 0; gone < ms; gone += 16) now = step(now, 16, where);
  return now;
};

describe("wandering", () => {
  it("rests, takes a short walk, then rests again", () => {
    const walking = live(resting, 1100);
    expect(walking.mode).toBe("walk");
    expect(Math.abs(walking.target - 500)).toBeLessThanOrEqual(320);
    const after = live(walking, 9000);
    expect(after.x).not.toBe(500);
  });

  it("never leaves the page by itself, even when the window shrinks", () => {
    const random = [0.99, 0.01, 0.7, 0.2];
    let turn = 0;
    const where = { ...world, max: 300, random: () => random[turn++ % random.length] };
    let bot = { ...resting, x: 900 };
    for (let i = 0; i < 4000; i++) {
      bot = notice(step(bot, 16, where));
      expect(bot.x).toBeGreaterThanOrEqual(40);
      expect(bot.x).toBeLessThanOrEqual(300);
    }
  });

  it("dozes off when nothing happens, and wakes when something does", () => {
    const asleep = live(resting, SLEEP_AFTER + 20000);
    expect(asleep.mode).toBe("sleep");
    expect(live(asleep, 60000).x).toBe(asleep.x);
    expect(notice(asleep)).toMatchObject({ mode: "idle", quiet: 0 });
  });
});

describe("being played with", () => {
  it("hops when poked, then settles", () => {
    const hopping = poke(resting, world);
    expect(hopping.mode).toBe("hop");
    expect(live(hopping, 1000).mode).toBe("idle");
  });

  it("runs to the far side when poked three times in a row", () => {
    const fled = poke(poke(poke(resting, world), world), world);
    expect(fled).toMatchObject({ mode: "run", target: 1000 });
    expect(poke(live(poke(poke(resting, world), world), 5000), world).mode).toBe("hop");
  });

  it("comes when called, and hops once it is there", () => {
    let bot = call(resting, 100, world);
    expect(bot).toMatchObject({ mode: "run", dir: -1 });
    while (bot.mode === "run") bot = step(bot, 16, world);
    expect(bot).toMatchObject({ mode: "hop", x: 100 });
  });

  it("runs off by the nearest edge, and comes back in from there", () => {
    expect(leave({ ...resting, x: 200 }, world).target).toBeLessThan(0);
    const gone = live(leave({ ...resting, x: 900 }, world), 4000);
    expect(gone.mode).toBe("gone");
    const back = enter(gone, world);
    expect(back.mode).toBe("walk");
    const settled = live(back, 6000);
    expect(settled.x).toBeLessThanOrEqual(1000);
  });
});

it("hops up and lands again", () => {
  expect(hopHeight(resting)).toBe(0);
  const hop = poke(resting, world);
  expect(hopHeight(hop)).toBe(0);
  expect(hopHeight({ ...hop, left: hop.left / 2 })).toBeGreaterThan(15);
  expect(hopHeight({ ...hop, left: 0 })).toBe(0);
});
