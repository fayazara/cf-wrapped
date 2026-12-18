import { Screen } from "./screen.js";
import { ring } from "./art.js";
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
test("nine chapters resize with a static final grid", () => {
  assert.equal(book.slides.length, 9);
  for (const [w, h] of [
    [64, 20],
    [80, 24],
    [120, 36],
    [208, 60],
  ]) {
    for (const i of book.slides.keys()) {
      const s = frame(book, i, w, h, 1.5);
      assert.equal(s.chars.length, w * h);
      assert.match(s.ansi(), /DEMO/);
      if (i === 8) {
        const content = s.chars.join("");
        for (const label of [
          "Domains",
          "HTTP requests",
          "sent",
          "Est. invocations",
          "New Workers",
          "Top Worker calls",
          "data centers",
          "resources",
          "The Serial Shipper",
          "Workers",
          "D1",
          "KV",
          "R2",
        ])
          assert.ok(content.includes(label), label);
        assert.doesNotMatch(content, /midnight-api|quit|move/);
        assert.equal(s.ansi(), frame(book, i, w, h, 30).ansi());
        continue;
      }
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
    http: undefined,
    domains: undefined,
    locations: undefined,
    created: undefined,
    scripts: undefined,
    stack: [],
    warnings: ["Workers"],
  });
  assert.deepEqual(
    b.slides.map((s) => s.title),
    ["REPLAY", "THE PULSE", "ENCORE", "WRAPPED"],
  );
  assert.match(frame(b, 1, 80, 24, 1).ansi(), /29 days reported/);
  assert.equal(b.intro, "PARTIAL DATA");
});
test("Worker names cannot inject terminal control sequences", () => {
  const b = story({ ...demo, scripts: [["a\x1b[2J\nb", 100]] });
  assert.ok(!b.slides[4].summary.includes("\x1b"));
  assert.ok(!frame(b, 4, 80, 24, 1).chars.includes("\x1b"));
});
test("six missing days leave six dots and all 24 recorded bars visible", () => {
  const b = story({ ...demo, daily: demo.daily.slice(6) });
  const s = frame(b, 1, 208, 60, 2);
  const plot = s.chars.slice(11 * s.w, (s.h - 6) * s.w);
  assert.equal(plot.filter((c) => c === "·").length, 6);
  for (let i = 0; i < 30; i++) {
    const x = Math.floor(4 + (200 * i) / 30);
    const hasBar = plot.some(
      (c, j) => j % s.w >= x && j % s.w < x + 5 && c >= "⠁" && c <= "⣿",
    );
    assert.equal(hasBar, i >= 6, "day " + i);
  }
});
test("missing analytics leave inventory intact and never invent activity", () => {
  const b = story({
    ...demo,
    demo: false,
    daily: undefined,
    http: undefined,
    domains: undefined,
    locations: undefined,
    scripts: undefined,
    warnings: ["traffic"],
  });
  const text = frame(b, b.slides.length - 1, 80, 24, 1).chars.join("");
  assert.match(text, /PARTIAL DATA/);
  assert.match(text, /94 resources/);
  assert.doesNotMatch(text, /NaN|undefined|Infinity/);
});
test("HTTP traffic is independent of invocations and counts only returned days", () => {
  const b = story({
    ...demo,
    domains: 17,
    http: [
      { day: demo.days[9], hits: 2000000, bytes: 93000000000 },
      { day: demo.days[22], hits: 376783, bytes: 544266137 },
    ],
  });
  assert.match(
    b.slides[2].summary,
    /17 domains today · 2,376,783 estimated HTTP requests · 93.54 GB sent · 2 reporting days/,
  );
  const text = frame(b, b.slides.length - 1, 100, 32, 1).chars.join("");
  for (const value of ["2,376,783", "93.54 GB", "HTTP 2 / Workers 30"])
    assert.ok(text.includes(value));
});
test("domain inventory survives unavailable HTTP analytics", () => {
  const b = story({ ...demo, domains: 17, http: undefined });
  assert.match(
    b.slides[2].summary,
    /17 domains today · HTTP traffic unavailable/,
  );
  assert.match(frame(b, 2, 64, 20, 1).ansi(), /17 domains/);
});
test("each headline has its own dithered illustration and background", () => {
  for (const [w, h, first, last] of [
    [80, 24, 3, 5],
    [148, 46, 7, 11],
  ]) {
    const grid = frame(book, book.slides.length - 1, w, h, 1);
    const backgrounds = new Set();
    for (let card = 0; card < 4; card++) {
      const x = Math.floor((w * (card + 0.5)) / 4);
      backgrounds.add(grid.backgrounds[w + x]);
      let dots = 0;
      for (let y = first; y < last; y++) {
        const start = y * w + Math.floor((w * card) / 4);
        dots += grid.chars
          .slice(start, start + Math.floor(w / 4))
          .filter((c) => c >= "⠁" && c <= "⣿").length;
      }
      assert.ok(dots > 3);
    }
    assert.equal(backgrounds.size, 4);
  }
});
test("wide inventory tiles preserve every dot of the donut", () => {
  const index = book.slides.findIndex((s) => s.title === "THE MIX");
  for (const [w, h] of [
    [64, 20],
    [105, 29],
    [120, 36],
    [202, 60],
  ]) {
    const s = frame(book, index, w, h, 2);
    const reference = new Screen(w, h);
    ring(
      reference,
      w * 0.55,
      h * 2,
      Math.floor(Math.min(w * 0.44, (h - 8) * 2)),
      demo.stack,
      2,
    );
    reference.chars.forEach((c, i) => {
      if (c !== " ") assert.equal(s.chars[i], c);
    });
    const text = s.chars.join("");
    assert.match(text, /51.1%/);
    if (w >= 105)
      for (const name of [
        "Workers",
        "D1 databases",
        "KV namespaces",
        "R2 buckets",
      ])
        assert.ok(text.includes(name));
  }
});
test("wide reach ranks cities with shares of all reported invocations", () => {
  const index = book.slides.findIndex((s) => s.title === "GLOBAL REACH");
  const s = frame(book, index, 202, 60, 2);
  const text = s.chars.join("");
  for (const label of [
    "Data centers",
    "Est. invocations",
    "SIN   Singapore",
    "24.0%",
    "LHR   London",
    "9.0%",
  ])
    assert.ok(text.includes(label));
});
