import {
  Screen,
  ink,
  muted,
  orange,
  mint,
  pink,
  blue,
  gold,
  dim,
  palette,
  clean,
} from "./screen.js";
import { aurora, globe, ring, cities } from "./art.js";
const num = (n) => n.toLocaleString("en-US");
const short = (n) =>
  n.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 });
const date = (d) =>
  new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
const sum = (rows) => rows.reduce((s, [, n]) => s + n, 0);
const pad = (n) => String(n).padStart(2, "0");
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const ease = (t) => 1 - (1 - Math.min(1, t * 1.25)) ** 3;
function bars(s, series, t, color) {
  const w = s.w - 8,
    bottom = s.h - 7,
    height = (s.h - 17) * 4,
    step = (w * 2) / series.length;
  const max = Math.max(...series);
  for (let i = 0; i < series.length; i++) {
    const n = series[i],
      x = 8 + step * i;
    if (n == null) {
      s.put(x / 2, bottom, "·", muted);
      continue;
    }
    for (
      let j = 0;
      j < Math.round(((height * n) / max) * ease(Math.max(0, t - i * 0.011)));
      j++
    )
      for (let k = 0; k < Math.max(1, step - 2.3); k++) {
        s.dot(
          x + k,
          bottom * 4 + 3 - j,
          n === max ? gold : color,
          0.48 + (0.45 * j) / height + 0.1 * Math.sin(j * 0.4 - t * 3),
        );
      }
  }
}
function list(s, rows, t, x, y, w, count, bar) {
  const max = rows[0][1];
  rows.slice(0, count).forEach(([name, n], i) => {
    const r = y + i * (bar ? 2 : 1),
      right = short(n);
    s.text(x, r, pad(i + 1), palette[i]);
    s.text(x + 4, r, cut(clean(name), w - 6 - right.length));
    s.text(x + w - right.length, r, right, muted);
    if (bar)
      for (let j = 0; j < (w - 4) * 2; j++)
        for (let k = 0; k < 2; k++)
          s.dot(
            (x + 4) * 2 + j,
            (r + 1) * 4 + k,
            j < (((w - 4) * 2 * n) / max) * ease(t) ? palette[i] : dim,
            0.86,
          );
  });
}
export function story(d) {
  const slides = [];
  function add(title, period, summary, draw) {
    slides.push({ title, period, summary, draw });
  }
  const range = date(d.days[0]) + " – " + date(d.days.at(-1)) + " UTC";
  const intro = d.demo
    ? "DEMO"
    : d.warnings.length
      ? "PARTIAL DATA"
      : "LIVE DATA";
  const total = d.daily && sum(d.daily),
    resources = sum(d.stack);
  add("REPLAY", String(d.year), "Cloudflare Wrapped " + d.year, (s, t) => {
    aurora(s, t);
    const y = Math.floor(s.h * 0.4) - 2;
    s.center(y - 2, "C L O U D F L A R E    /    " + d.year, orange);
    s.big(y, "WRAPPED");
    s.center(s.h - 4, "Your time on the edge", ink);
  });
  if (total) {
    const [peak, n] = d.daily.reduce((a, b) => (a[1] > b[1] ? a : b));
    add(
      "THE PULSE",
      range,
      num(total) +
        " estimated Worker invocations across " +
        d.daily.length +
        " reporting days. Peak " +
        date(peak) +
        " · " +
        num(n),
      (s, t) => {
        s.big(4, short(Math.round(total * ease(t))), mint);
        s.center(8, num(total) + " estimated Worker invocations");
        bars(
          s,
          d.days.map((day) => d.daily.find(([k]) => day === k)?.[1]),
          t,
          mint,
        );
        s.text(4, s.h - 5, date(d.days[0]), muted);
        s.center(s.h - 5, "Peak  " + date(peak) + "  /  " + num(n), gold);
        s.text(
          s.w - 4 - date(d.days.at(-1)).length,
          s.h - 5,
          date(d.days.at(-1)),
          muted,
        );
        if (d.daily.length < 30)
          s.center(9, d.daily.length + " days reported    · = no data", muted);
      },
    );
  }
  if (d.locations?.length) {
    const rows = d.locations.map(([code, n]) => [
      cities[code]?.[2]?.normalize("NFD").replace(/[\u0300-\u036f]/g, "") ||
        code,
      n,
    ]);
    add(
      "GLOBAL REACH",
      range,
      d.locations.length +
        " data centers · " +
        rows
          .slice(0, 5)
          .map(([name, n]) => name + " " + num(n))
          .join(", "),
      (s, t) => {
        const x = Math.floor(s.w * 0.54),
          y = Math.floor(s.h / 2) - 6;
        globe(
          s,
          s.w * 0.54,
          s.h * 2,
          Math.floor(Math.min(s.w * 0.46, (s.h - 8) * 2)),
          d.locations,
          t,
        );
        s.big(y, String(d.locations.length), blue, x, s.w - x - 3);
        s.text(x, y + 4, "Cloudflare data centers");
        s.text(x, y + 6, "TOP COLOS  /  EST. CALLS", muted);
        list(s, rows, t, x, y + 7, s.w - x - 4, 5, false);
      },
    );
  }
  if (d.scripts?.length) {
    add(
      "ON REPEAT",
      range,
      "Top Workers by estimated invocations · " +
        d.scripts
          .slice(0, 5)
          .map(([name, n]) => clean(name) + " " + num(n))
          .join(", "),
      (s, t) => {
        const y = Math.floor((s.h - 13) / 2),
          x = Math.floor(s.w * 0.12);
        s.center(y, "Your most played Workers", orange);
        const share = Math.round((100 * d.scripts[0][1]) / sum(d.scripts));
        s.center(
          y + 1,
          "No. 1 handled " + share + "% of ranked invocations",
          muted,
        );
        list(s, d.scripts, t, x, y + 3, s.w - 2 * x, 5, true);
      },
    );
  }
  const months = Array(12).fill(0);
  for (const stamp of d.created || [])
    if (stamp?.startsWith(d.year + "-"))
      months[Number(stamp.slice(5, 7)) - 1]++;
  const births = months.reduce((a, b) => a + b, 0);
  if (births) {
    const names = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
    const best = names[months.indexOf(Math.max(...months))];
    add(
      "BUILD SEASON",
      d.year + " TO DATE",
      births +
        " current Workers created this year · " +
        best +
        " led with " +
        Math.max(...months),
      (s, t) => {
        s.big(4, String(births), pink);
        s.center(8, "current Workers created in " + d.year);
        s.center(9, best + " hit the high of " + Math.max(...months), gold);
        bars(s, months, t, pink);
        names.forEach((name, i) =>
          s.text(
            4 + (i * (s.w - 8)) / 12,
            s.h - 5,
            name,
            name === best ? gold : muted,
          ),
        );
      },
    );
  }
  if (resources) {
    add(
      "THE MIX",
      "CURRENT INVENTORY",
      d.stack.map(([name, n]) => name + " " + n).join(" · "),
      (s, t) => {
        const x = Math.floor(s.w * 0.55),
          y = Math.floor(s.h / 2) - 5;
        ring(
          s,
          s.w * 0.55,
          s.h * 2,
          Math.floor(Math.min(s.w * 0.44, (s.h - 8) * 2)),
          d.stack,
          t,
        );
        s.text(
          (s.w * 0.55 - String(resources).length) / 2,
          s.h / 2,
          String(resources),
        );
        s.text(x, y, "Your Cloudflare mix");
        d.stack.forEach(([name, n], i) => {
          s.text(x, y + 3 + i * 2, "██  " + name, palette[i]);
          s.text(x + 17, y + 3 + i * 2, num(n));
        });
      },
    );
  }
  const signature =
    d.locations?.length >= 100
      ? "The Globetrotter"
      : births >= 24
        ? "The Serial Shipper"
        : d.stack.filter(([, n]) => n).length >= 4
          ? "The Polymath"
          : d.scripts?.length === 1
            ? "The Solo Artist"
            : "The Builder";
  add(
    "ENCORE",
    range,
    resources || total ? signature : "No activity reported",
    (s, t) => {
      aurora(s, t, true);
      const y = Math.floor(s.h * 0.34) - 2;
      s.center(y - 1, "C L O U D F L A R E    /    W R A P P E D", mint);
      s.big(y + 1, String(d.year));
      if (resources || total) s.center(y + 5, "✦  " + signature + "  ✦", gold);
      const stats = [
        total && short(total) + " est. calls",
        d.locations?.length && d.locations.length + " colos",
        births && births + " born in " + d.year,
        resources && resources + " resources",
      ].filter(Boolean);
      s.center(
        s.h - 4,
        stats.slice(0, 3).join("   /   ") || "No activity reported",
      );
    },
  );
  return { slides, intro };
}
export function frame(book, index, w, h, t, paused = false) {
  const s = new Screen(w, h),
    { slides, intro } = book,
    slide = slides[index];
  if (w < 64 || h < 20) {
    s.center(Math.floor(h / 2), "Resize to 64 × 20 or larger", orange);
    return s;
  }
  slide.draw(s, t);
  const label = "▰▰  cf wrapped   /   " + slide.title;
  s.text(3, 1, label, orange);
  s.text(w - slide.period.length - 3, 1, slide.period, muted);
  const step = (w - 5) / slides.length;
  for (let i = 0; i < slides.length; i++)
    s.text(
      3 + Math.floor(i * step),
      2,
      "━".repeat(Math.floor((i + 1) * step) - Math.floor(i * step) - 1),
      i <= index ? orange : dim,
    );
  const footer =
    "← → move   " +
    (index === slides.length - 1
      ? "r replay"
      : paused
        ? "space play"
        : "space pause") +
    "   q quit";
  s.text(
    3,
    h - 2,
    pad(index + 1) + " / " + pad(slides.length) + "  " + intro,
    intro === "LIVE DATA" ? muted : gold,
  );
  s.text(w - footer.length - 3, h - 2, footer, muted);
  return s;
}
