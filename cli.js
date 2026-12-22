#!/usr/bin/env node
import { parseArgs } from "node:util";
import { stdin, stdout } from "node:process";
import { load } from "./data.js";
import { story, frame } from "./story.js";
import { Screen, orange, muted, clean } from "./screen.js";

const help = `cf-wrapped [--demo] [--profile NAME] [--account ID] [--manual] [--plain]

Use the current cf account for a read-only terminal replay.
  --demo       Use fictional data, entirely offline
  --profile    Pass an existing profile name to cf
  --account    Select one Cloudflare account by ID
  --manual     Wait for arrow keys instead of advancing automatically
  --plain      Print a text recap (automatic when piped)
  --help       Show this message

s for the share grid, left/right to move, space to pause or play, r to replay, q to quit.`;
async function main() {
  const { values } = parseArgs({
    options: {
      demo: { type: "boolean" },
      account: { type: "string" },
      profile: { type: "string" },
      manual: { type: "boolean" },
      plain: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) return console.log(help);
  if (
    values.plain ||
    !stdout.isTTY ||
    !stdin.isTTY ||
    process.env.TERM === "dumb" ||
    process.env.NO_COLOR
  ) {
    const d = await load(values);
    console.log(
      story(d)
        .slides.map(({ title, summary, period }) =>
          summary ? title + "  /  " + period + "\n" + summary : "",
        )
        .filter(Boolean)
        .join("\n\n") + (d.demo ? "\nDEMO" : ""),
    );
    if (d.warnings.length)
      console.error("Unavailable: " + d.warnings.join(", "));
    return;
  }
  let last = performance.now();
  let book,
    index = 0,
    paused = !!values.manual,
    start = performance.now(),
    clock = 0,
    done = 0,
    timer,
    closed = false;
  function close() {
    if (closed) return;
    closed = true;
    clearInterval(timer);
    stdin.setRawMode(false);
    stdin.pause();
    stdout.write("\x1b[0m\x1b[?7h\x1b[?25h\x1b[?1049l");
  }
  process.once("exit", close);
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"])
    process.once(signal, () => {
      close();
      process.exit();
    });
  let picker;
  function chooseAccount(accounts) {
    return new Promise((resolve) => {
      picker = { accounts, selected: 0, resolve };
      draw();
    });
  }
  let lastGridSize;
  function go(n) {
    lastGridSize = undefined;
    index = Math.max(0, Math.min(book.slides.length - 1, n));
    start = performance.now();
    clock = 0;
  }
  function draw() {
    if (closed || stdout.writableNeedDrain) return;
    const w = stdout.columns,
      h = stdout.rows,
      now = performance.now();
    if (!book) {
      const s = new Screen(w, h);
      if (picker) {
        const { accounts, selected } = picker;
        const { name, id } = accounts[selected];
        s.center(
          h / 2 - 3,
          "Choose an account  " + (selected + 1) + " / " + accounts.length,
          orange,
        );
        s.center(h / 2 - 1, clean(name || "Unnamed").slice(0, w - 2));
        s.center(h / 2, id, muted);
        s.center(h / 2 + 2, "← → change   Enter select   q quit", muted);
        return stdout.write(s.ansi());
      }
      s.center(h / 2 - 1, "C L O U D F L A R E    /    W R A P P E D", orange);
      s.center(
        h / 2 + 1,
        "Reading cf  " + "━".repeat(done) + "─".repeat(10 - done),
        muted,
      );
      return stdout.write(s.ansi());
    }
    if (!paused && w >= 64 && h >= 20) clock += now - last;
    last = now;
    if (!paused && clock > 8500 && index < book.slides.length - 1)
      go(index + 1);
    if (book.slides[index].static) {
      const size = w + "x" + h;
      if (lastGridSize === size) return;
      lastGridSize = size;
    }
    stdout.write(
      frame(book, index, w, h, Math.max(0, now - start) / 1000, paused).ansi(),
    );
  }
  try {
    stdout.write("\x1b[?1049h\x1b[?25l\x1b[?7l");
    stdin.setRawMode(true);
    stdin.on("data", (buf) => {
      const key = buf.toString();
      if (["q", "\x03", "\x1b"].includes(key)) {
        close();
        process.exit();
      }
      if (picker) {
        const { selected, accounts, resolve } = picker;
        const count = accounts.length;
        if (key === "\r") {
          picker = undefined;
          resolve(accounts[selected].id);
        } else if (["\x1b[A", "\x1b[D"].includes(key)) {
          picker.selected = (selected + count - 1) % count;
        } else if (["\x1b[B", "\x1b[C"].includes(key)) {
          picker.selected = (selected + 1) % count;
        }
        return draw();
      }
      if (!book) return;
      if (key === " ") paused = !paused;
      if (key === "s") go(book.slides.length - 1);
      if (key === "r") go(0);
      if (["\x1b[C", "\r", "l", "n"].includes(key)) go(index + 1);
      if (["\x1b[D", "h", "p"].includes(key)) go(index - 1);
      draw();
    });
    draw();
    timer = setInterval(draw, 66);
    book = story(
      await load({ ...values, chooseAccount, report: () => done++ }),
    );
    last = performance.now();
    go(0);
    draw();
  } catch (e) {
    close();
    throw e;
  }
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
