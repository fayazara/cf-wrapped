import { test } from "node:test";
import assert from "node:assert/strict";
import { load, dates } from "./data.js";
import { story, frame } from "./story.js";
const demo = await load({ demo: true, now: new Date("2026-12-18T02:00Z") });
const book = story(demo);
test("30 completed days across UTC year boundary", () => {
  const days = dates(new Date("2026-01-01T02:00:00+05:30"));
  assert.equal(days[0], "2025-12-01");
  assert.equal(days.at(-1), "2025-12-30");
  assert.equal(days.length, 30);
});
test("peak is selected by volume, not date order", () => {
  assert.match(book.slides[1].summary, /Peak Dec 9 · 100,185/);
});
test("all seven chapters render, resize and animate without overflowing", () => {
  assert.equal(book.slides.length, 7);
  for (const [w, h] of [
    [64, 20],
    [80, 24],
    [120, 36],
  ]) {
    for (const i of book.slides.keys()) {
      const s = frame(book, i, w, h, 1.5);
      assert.equal(s.chars.length, w * h);
      assert.match(s.ansi(), /DEMO/);
      assert.ok(s.chars.join("").includes(book.slides[i].title));
      assert.notEqual(s.ansi(), frame(book, i, w, h, 0.1).ansi());
    }
  }
  assert.match(frame(book, 0, 50, 14, 1).ansi(), /Resize/);
});
test("partial data skips missing chapters and keeps missing days distinct", () => {
  const b = story({
    ...demo,
    demo: false,
    daily: demo.daily.slice(1),
    locations: undefined,
    created: undefined,
    scripts: undefined,
    stack: [],
    warnings: ["Workers"],
  });
  assert.deepEqual(
    b.slides.map((s) => s.title),
    ["REPLAY", "THE PULSE", "ENCORE"],
  );
  assert.match(frame(b, 1, 80, 24, 1).ansi(), /29 days reported/);
  assert.equal(b.intro, "PARTIAL DATA");
});
test("Worker names cannot inject terminal control sequences", () => {
  const b = story({ ...demo, scripts: [["a\x1b[2J\nb", 100]] });
  assert.ok(!b.slides[3].summary.includes("\x1b"));
  assert.ok(!frame(b, 3, 80, 24, 1).chars.includes("\x1b"));
});
