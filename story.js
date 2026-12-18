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
import {
  aurora,
  globe,
  ring,
  cities,
  cloud,
  headlineArt,
  productMark,
} from "./art.js";
const num = (n) => n.toLocaleString("en-US");
const short = (n) =>
  n.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 });
function bandwidth(bytes) {
  if (bytes == null) return "—";
  const units = ["B", "KB", "MB", "GB", "TB", "PB", "EB"];
  let i = 0;
  while (bytes >= 1000 && i < units.length - 1) {
    bytes /= 1000;
    i++;
  }
  return (
    bytes.toLocaleString("en-US", { maximumFractionDigits: 2 }) + " " + units[i]
  );
}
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
function bars(s, series, t, color, top = 11, bottom = s.h - 7, inset = 4) {
  const w = s.w - inset * 2,
    height = (bottom - top + 1) * 4,
    step = (w * 2) / series.length;
  const max = Math.max(1, ...series.filter(Number.isFinite));
  for (let i = 0; i < series.length; i++) {
    const n = series[i],
      x = inset * 2 + step * i;
    if (!Number.isFinite(n)) {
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
  const daily = d.days.map((day) => d.daily?.find(([k]) => day === k)?.[1]);
  const [peak, n] =
    d.daily?.reduce((a, b) => (a[1] > b[1] ? a : b), [null, 0]) ?? [];
  if (total) {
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
        bars(s, daily, t, mint);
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
  const requests = d.http?.reduce((a, r) => a + r.hits, 0);
  const sent = d.http?.reduce((a, r) => a + r.bytes, 0);
  const workers = d.stack.find(([key]) => key === "Workers")?.[1];
  const domainLabel =
    d.domains == null ? "Domains unavailable" : num(d.domains) + " domains";
  if (d.http?.length || d.domains != null) {
    const traffic = d.http?.length
      ? num(requests) +
        " estimated HTTP requests · " +
        bandwidth(sent) +
        " sent · " +
        d.http.length +
        " reporting days"
      : "HTTP traffic unavailable";
    add("AT THE EDGE", range, domainLabel + " today · " + traffic, (s, t) => {
      if (!d.http?.length) {
        cloud(s, 4, Math.floor((s.h - 10) / 2));
        s.center(Math.floor(s.h / 2) + 1, domainLabel, orange);
        s.center(Math.floor(s.h / 2) + 3, traffic, muted);
        return;
      }
      s.big(4, short(Math.round(requests * ease(t))), orange);
      s.center(8, num(requests) + " estimated HTTP requests");
      s.center(
        9,
        bandwidth(sent) + " sent to visitors   /   " + domainLabel + " today",
        gold,
      );
      bars(
        s,
        d.days.map((day) => d.http.find((r) => r.day === day)?.hits),
        t,
        orange,
      );
      s.center(
        s.h - 5,
        d.http.length + " HTTP reporting days   ·   dots mark missing days",
        muted,
      );
    });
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
        globe(
          s,
          s.w * 0.54,
          s.h * 2,
          Math.floor(Math.min(s.w * 0.46, (s.h - 8) * 2)),
          d.locations,
          t,
        );
        reachPanel(s, d.locations, rows, t);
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
  const names = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  const best = names[months.indexOf(Math.max(...months))];
  if (births) {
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
        const radius = Math.floor(Math.min(s.w * 0.44, (s.h - 8) * 2));
        ring(s, s.w * 0.55, s.h * 2, radius, d.stack, t);
        mixPanel(s, d.stack, resources, radius, t);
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
    resources || total || requests || d.domains
      ? signature
      : "No activity reported",
    (s, t) => {
      aurora(s, t, true);
      const y = Math.floor(s.h * 0.34) - 2;
      s.center(y - 1, "C L O U D F L A R E    /    W R A P P E D", mint);
      s.big(y + 1, String(d.year));
      if (resources || total || requests || d.domains)
        s.center(y + 5, "✦  " + signature + "  ✦", gold);
      const stats = [
        total && short(total) + " est. calls",
        requests && short(requests) + " HTTP requests",
        d.domains && domainLabel,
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
  slides.push({
    title: "WRAPPED",
    static: true,
    draw: (s) =>
      bento(s, d, {
        intro,
        requests,
        sent,
        workers,
        range,
        total,
        resources,
        daily,
        peak,
        n,
        months,
        best,
        births,
        signature,
      }),
  });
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
  if (slide.static) return s;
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
    "   s grid   q quit";
  s.text(
    3,
    h - 2,
    pad(index + 1) + " / " + pad(slides.length) + "  " + intro,
    intro === "LIVE DATA" ? muted : gold,
  );
  const controls = w < 72 ? "← → move   s grid   q quit" : footer;
  s.text(w - controls.length - 3, h - 2, controls, muted);
  return s;
}

// A settled composition for screenshots. Never include account or script names.
function bento(
  s,
  d,
  {
    intro,
    requests,
    sent,
    workers,
    range,
    total,
    resources,
    daily,
    peak,
    n,
    months,
    best,
    births,
    signature,
  },
) {
  const margin = s.w >= 100 ? 3 : 1,
    gap = s.w >= 100 ? 2 : 1;
  const strip =
    s.h >= 40 ? 10 : s.h >= 30 ? 6 : s.h >= 26 ? 5 : s.h >= 24 ? 4 : 2;
  const offset = strip + (s.h >= 22 ? 1 : 0);
  const height = s.h - 2 - offset + (s.h < 22 ? 1 : 0),
    width = s.w - margin * 2 - gap * 2;
  const outer = Math.floor(width * 0.33),
    middle = width - outer * 2;
  const headline = [
    ["Workers", workers, orange],
    ["Domains", d.domains, pink],
    ["HTTP requests", requests, mint],
    ["Data sent", sent, blue],
  ];
  const span = (s.w - margin * 2 + gap) / 4;
  headline.forEach(([label, value, color], i) => {
    const x = Math.floor(i * span),
      p = new Screen(Math.floor((i + 1) * span) - x - gap, strip);
    const display =
      value == null ? "—" : i === 3 ? bandwidth(value) : num(value);
    let [digits, unit] =
      i === 3 ? display.split(" ") : [value != null ? short(value) : "", ""];
    if (unit && digits.length * 6 > p.w - 1)
      digits = String(Math.round(Number(digits) * 10) / 10);
    const large = strip >= 10 && value != null && digits.length * 6 <= p.w - 1;
    if (large) {
      p.big(1, digits, color, null, p.w - 2);
      p.center(5, unit ? unit + " sent" : label);
    } else {
      p.center(
        strip >= 5 ? 1 : 0,
        display.length > p.w ? short(value) : display,
        color,
      );
      p.center(strip >= 5 ? 2 : 1, label);
    }
    if (value != null)
      headlineArt(p, large ? 6 : strip >= 5 ? 3 : 2, i, d.http);
    s.tile(margin + x, s.h < 22 ? 0 : 1, p, tileColors[[0, 3, 2, 1][i]]);
  });
  const column = (x, w, ratio, top, bottom) => {
    const h = Math.round((height - 1) * ratio);
    for (const [y, rows, [tint, paint]] of [
      [1, h, top],
      [h + 2, height - h - 1, bottom],
    ]) {
      const panel = new Screen(w, rows);
      paint(panel);
      s.tile(x, y + offset - (s.h < 22 ? 1 : 0), panel, tint);
    }
  };
  function metric(p, value, label, color) {
    const large =
      p.h >= 12 && value != null && short(value).length * 6 - 1 <= p.w - 2;
    if (large) p.big(1, short(value), color, null, p.w - 2);
    else p.center(1, value == null ? "—" : num(value), color);
    const exact = large && value >= 1000 ? num(value) + " " : "";
    p.center(
      large ? 5 : 2,
      exact.length + label.length < p.w ? exact + label : label,
    );
    return large ? 7 : 3;
  }
  column(
    margin,
    outer,
    0.57,
    [
      "0d2026",
      (p) => {
        const start = metric(p, total, "Est. invocations", mint);
        if (peak) {
          const end = p.h - 4;
          if (end >= start) bars(p, daily, 2, mint, start, end, 1);
          p.center(
            p.h - 3,
            date(peak) + " · " + (num(n).length > p.w - 10 ? short(n) : num(n)),
            gold,
          );
          p.center(p.h - 2, "Peak day", muted);
        }
      },
    ],
    [
      "211326",
      (p) => {
        const start = metric(
          p,
          d.created ? births : null,
          "New Workers · " + d.year,
          pink,
        );
        if (births) {
          if (p.h - 3 >= start) bars(p, months, 2, pink, start, p.h - 3, 1);
          p.center(p.h - 2, best + " high · " + Math.max(...months), gold);
        }
      },
    ],
  );
  column(
    margin + outer + gap,
    middle,
    0.65,
    [
      "291525",
      (p) => {
        const large = p.w >= 43 && p.h >= 20;
        const rows = Math.min(
          Math.floor((p.w - 2) * 0.226),
          Math.max(3, Math.floor(p.h * (large ? 0.23 : 0.29))),
        );
        const top = p.h >= 12 ? 1 : 0;
        if (p.h >= 16) aurora(p, 1.6);
        cloud(p, top, rows);
        const y = top + rows + (p.h >= 18 ? 1 : 0);
        p.center(y, "C L O U D F L A R E", ink);
        if (large) {
          p.big(y + 1, "WRAPPED", ink, null, p.w - 2);
          p.center(y + 5, String(d.year), gold);
        } else p.center(y + 1, "WRAPPED  " + d.year, gold);
        p.center(p.h - 3, signature, ink);
        p.center(p.h - 2, intro === "LIVE DATA" ? "✦" : intro, orange);
      },
    ],
    [
      "231a19",
      (p) => {
        const top = d.scripts?.[0]?.[1];
        const percent = top ? Math.round((100 * top) / sum(d.scripts)) : 0;
        const start = metric(p, top, "Top Worker calls", orange);
        if (top) {
          const width = 2 * (p.w - 4),
            height = (p.h - 2 - start) * 4;
          // Each stripe represents one of the five busiest Workers.
          const ranked = d.scripts.slice(
            0,
            Math.min(5, Math.max(1, Math.floor(height / 3))),
          );
          for (const [i, [, hits]] of ranked.entries()) {
            const stride = height / ranked.length;
            for (let x = 0; x < width; x++)
              for (let y = 0; y < Math.max(1, stride - 2); y++)
                p.dot(
                  x + 4,
                  start * 4 + i * stride + y,
                  x < (width * hits) / top ? palette[i] : dim,
                  0.78,
                );
          }
          p.center(p.h - 2, percent + "% of ranked calls", gold);
        }
      },
    ],
  );
  column(
    s.w - margin - outer,
    outer,
    0.53,
    [
      "111936",
      (p) => {
        const h = p.h - 4;
        if (d.locations?.length)
          globe(
            p,
            p.w,
            h * 2,
            Math.floor(Math.min(p.w * 0.84, h * 1.8)),
            d.locations,
            2,
          );
        p.center(p.h - 4, (d.locations?.length ?? "—") + " data centers", blue);
        const [code, count] = d.locations?.[0] ?? [];
        if (code)
          p.center(
            p.h - 2,
            (p.w >= 28 ? "Top · " : "") +
              clean(code) +
              " · " +
              short(count) +
              " calls",
            ink,
          );
      },
    ],
    [
      "17182b",
      (p) => {
        const space = p.h - 7;
        if (space >= 4 && resources)
          ring(
            p,
            p.w,
            space * 2,
            Math.floor(Math.min(p.w * 0.8, space * 1.8)),
            d.stack,
            2,
          );
        p.center(
          Math.max(0, space),
          d.stack.length ? num(resources) + " resources" : "Inventory —",
          ink,
        );
        const left = Math.max(1, Math.floor((p.w - 18) / 2));
        d.stack.forEach(([key, v], i) => {
          const row = p.h - 5 + i;
          p.text(left, row, "▪ " + key, palette[i]);
          p.text(p.w - left - num(v).length, row, num(v));
        });
      },
    ],
  );
  s.center(
    s.h - 1,
    range +
      "  ·  HTTP " +
      (d.http?.length ?? "—") +
      " / Workers " +
      (d.daily?.length ?? "—") +
      " days reported",
    muted,
  );
}

const tileColors = ["291913", "151b38", "0c2525", "2a1325"];
const percent = (n, total) =>
  total ? ((100 * n) / total).toFixed(1) + "%" : "—";
function meter(s, x, y, width, height, fraction, color, t) {
  const end = width * 2 * fraction * ease(Math.max(0, t));
  for (let i = 0; i < width * 2; i++)
    for (let j = 0; j < height * 4 - 1; j++) {
      const lit = i < end;
      s.dot(
        x * 2 + i,
        y * 4 + j,
        lit ? color : dim,
        lit ? 0.76 + 0.17 * Math.cos(i * 0.24 - t * 3) : 0.36,
      );
    }
}

function reachPanel(s, locations, rows, t) {
  const x = Math.floor(s.w * 0.54),
    w = s.w - x - 4;
  const total = sum(rows),
    count = Math.min(5, rows.length);
  const wide = w >= 44 && s.h >= 27;
  const head = wide ? Math.min(10, Math.floor(s.h * 0.23)) : 6;
  const stride = Math.min(6, Math.floor((s.h - 7 - head - 2) / count));
  const y = Math.floor((s.h - head - 2 - count * stride) / 2);
  if (wide) {
    const width = Math.floor((w - 2) / 2);
    [
      [String(rows.length), "Data centers", blue, 1],
      [short(total), "Est. invocations", mint, 2],
    ].forEach(([value, label, color, tint], i) => {
      const panel = new Screen(width, head),
        top = Math.floor((head - 5) / 2);
      panel.big(top, value, color);
      panel.center(top + 4, label);
      s.tile(x + i * (width + 2), y, panel, tileColors[tint]);
    });
  } else {
    s.big(y, String(rows.length), blue, x, w);
    s.text(x, y + 4, "Cloudflare data centers");
  }
  const titleY = y + head + (wide ? 1 : 0);
  s.text(x, titleY, "TOP COLOS", muted);
  const caption = wide ? "EST. CALLS    SHARE" : "EST. CALLS";
  s.text(x + w - caption.length, titleY, caption, muted);
  rows.slice(0, count).forEach(([city, n], i) => {
    const line = titleY + (wide ? 2 : 1) + stride * i;
    const label = wide
      ? clean(locations[i][0]) + "   " + clean(city)
      : clean(city);
    const value = wide
      ? num(n) + "   " + percent(n, total).padStart(6)
      : short(n);
    s.text(x, line, pad(i + 1), palette[i]);
    s.text(x + 4, line, cut(label, w - value.length - 6));
    s.text(x + w - value.length, line, value, ink);
    if (stride >= 2)
      meter(
        s,
        x,
        line + 1,
        w,
        Math.max(1, stride - 2),
        n / Math.max(1, rows[0][1]),
        palette[i],
        t - i * 0.07,
      );
  });
}

function mixPanel(s, stack, total, radius, t) {
  const center = Math.floor(s.w * 0.275),
    mid = Math.floor(s.h / 2);
  // Leave room for all six label rows inside the donut's inner circle.
  const available =
    Math.floor(Math.sqrt(Math.max(0, (radius * 0.64) ** 2 - 14 ** 2))) - 2;
  if (available >= Math.max(9, 6 * String(total).length - 1)) {
    const label = new Screen(available, 6);
    label.big(0, String(total), ink, null, available);
    label.center(5, available >= 15 ? "TOTAL RESOURCES" : "RESOURCES", muted);
    s.tile(center - Math.floor(available / 2), mid - 3, label, "090a17");
  } else s.text(center - String(total).length / 2, mid, String(total));
  const x = Math.floor(s.w * 0.55),
    w = s.w - x - 4;
  if (w < 41 || s.h < 29) {
    const stride = Math.min(5, Math.floor((s.h - 9) / stack.length));
    const y = Math.floor((s.h - stride * stack.length - 2) / 2);
    s.text(x, y, "Your Cloudflare mix", muted);
    stack.forEach(([name, n], i) => {
      const line = y + 2 + i * stride,
        value = num(n) + "  " + percent(n, total).padStart(6);
      s.text(x, line, "▪ " + name, palette[i]);
      s.text(x + w - value.length, line, value);
      meter(
        s,
        x,
        line + 1,
        w,
        Math.max(1, stride - 2),
        n / total,
        palette[i],
        t,
      );
    });
    return;
  }
  const gap = 2,
    cols = Math.min(stack.length, 2),
    rows = Math.ceil(stack.length / cols);
  const width = Math.floor((w - gap * (cols - 1)) / cols);
  const height = Math.min(21, Math.floor((s.h - 10 - gap * (rows - 1)) / rows));
  const y = Math.floor((s.h - rows * height - (rows - 1) * gap) / 2);
  const names = {
    Workers: "Workers",
    D1: "D1 databases",
    KV: "KV namespaces",
    R2: "R2 buckets",
  };
  stack.forEach(([name, n], i) => {
    const p = new Screen(width, height),
      color = palette[i];
    const iconRows = height >= 14 ? height - 10 : height - 8;
    if (iconRows >= 4)
      productMark(p, name, height >= 14 ? 1 : 0.5, iconRows, color, t);
    const top =
      iconRows >= 4
        ? height - (height >= 14 ? 8 : 7)
        : Math.floor((height - 7) / 2);
    p.big(top, String(n), color);
    p.center(top + 4, names[name] || name);
    p.center(top + 5, percent(n, total), color);
    meter(p, 1, height - 1, width - 2, 1, n / total, color, t - i * 0.08);
    const odd = i === stack.length - 1 && stack.length % 2;
    s.tile(
      x + (odd ? Math.floor((w - width) / 2) : (i % cols) * (width + gap)),
      y + Math.floor(i / cols) * (height + gap),
      p,
      tileColors[i],
    );
  });
}
