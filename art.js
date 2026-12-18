import { readFileSync } from "node:fs";
import { orange, blue, mint, gold, pink, ink, dim, palette } from "./screen.js";
const land = readFileSync(new URL("./assets/land.bin", import.meta.url));
export const cities = JSON.parse(
  readFileSync(new URL("./assets/cities.json", import.meta.url)),
);
const { sin, cos, PI, abs, sqrt, atan2 } = Math,
  rad = PI / 180;
const spectrum = [
  "201d46",
  "38236c",
  "67389d",
  "ae478c",
  "f35c61",
  orange,
  gold,
  "fff2b4",
];
export function aurora(s, t, flip = false) {
  const w = s.w * 2,
    h = s.h * 4;
  for (let x = 0; x < w; x++) {
    const u = x / w,
      a = sin(6 * u + t * 0.45),
      b = cos(13 * u - t * 0.6);
    const ridge = 0.68 + 0.066 * a + 0.035 * b + 0.019 * sin(u * 24 + t);
    const flare = 0.55 + 0.2 * sin(u * 43 + 2 * a + t) + 0.1 * cos(u * 122 + t);
    for (let y = 13; y < h - 12; y++) {
      const v = y / h,
        d = v - ridge;
      const light =
        Math.exp((-abs(d) * (d > 0 ? 32 : 10)) / flare) +
        0.54 * Math.exp(-abs(d + 0.05 * sin(9 * u + t)) * 15) +
        0.23 * Math.exp(-abs(d + 0.15 + 0.06 * b) * 23);
      const k = Math.min(7, Math.floor(light * 5.8));
      if (v > 0.51 || v < 0.28) {
        const fade = v < 0.28 ? (0.28 - v) * 6 : (v - 0.51) * 10;
        s.dot(
          x,
          y,
          flip
            ? [
                "1b2446",
                "26376e",
                "3a59a4",
                blue,
                "59b7ef",
                mint,
                "a5ffdf",
                ink,
              ][k]
            : spectrum[k],
          Math.min(1, fade) * Math.min(0.96, light * 0.93 + 0.025),
        );
      }
    }
  }
}
export function globe(s, cx, cy, r, locations, t) {
  const points = locations.map(([code]) => cities[code]).filter(Boolean);
  const focus = points[0] || [20, 0];
  const spin = focus[1] * rad + t * 0.24 - 0.68,
    tilt = focus[0] * rad * 0.55;
  const ct = cos(tilt),
    st = sin(tilt);
  // A tilted orbital track passes behind the globe and crosses the near side.
  function orbit(front) {
    for (let i = 0; i < 480; i++) {
      const theta = (i * PI) / 240;
      if (sin(theta) > 0 !== front) continue;
      const x = r * 1.13 * cos(theta),
        y = r * 0.31 * sin(theta);
      const pulse = (theta + 2 * PI - ((t * 1.6) % (2 * PI))) % (2 * PI);
      if (pulse < 0.24 || i % 4 === 0)
        s.dot(
          cx + x * 0.91 + y * 0.41,
          cy - x * 0.41 + y * 0.91,
          pulse < 0.24 ? gold : orange,
        );
    }
  }
  orbit(false);
  for (let j = -r - 3; j <= r + 3; j++)
    for (let i = -r - 3; i <= r + 3; i++) {
      const x = i / r,
        y = -j / r,
        d = x * x + y * y,
        X = cx + i,
        Y = cy + j;
      if (d > 1) {
        if (d < 1 + 4 / r) s.dot(X, Y, blue, 0.37);
        continue;
      }
      const z = sqrt(1 - d),
        lat = Math.asin(y * ct + z * st) / rad,
        lon = atan2(x, z * ct - y * st) + spin;
      const a = ((Math.floor((lon / rad) * 2 + 360) % 720) + 720) % 720,
        b = Math.floor(180 - lat * 2);
      const dry = land[b * 90 + (a >> 3)] & (1 << (a % 8));
      const shine = 0.5 + 0.38 * z + 0.21 * y - 0.25 * x;
      const grid = abs(lat % 30) < 1.3 || abs((lon / rad) % 30) < 1.4;
      s.dot(
        X,
        Y,
        dry
          ? shine > 0.92
            ? "bed9ff"
            : shine > 0.56
              ? blue
              : "555dc9"
          : "354286",
        dry ? shine : grid ? 0.39 : 0.05,
      );
    }
  orbit(true);
  for (let n = 0; n < Math.min(35, points.length); n++) {
    const [lat, lon] = points[n].map(Number),
      a = lat * rad,
      b = lon * rad - spin;
    const x = sin(b) * cos(a),
      y = sin(a) * ct - cos(a) * cos(b) * st,
      z = sin(a) * st + cos(a) * cos(b) * ct;
    if (z < 0) continue;
    const X = cx + x * r,
      Y = cy - y * r;
    if (n < 5)
      for (let i = 0; i < 36; i++) {
        const size = 2 + ((t * 4 + n * 2) % 7);
        s.dot(
          X + size * cos(i * 0.175),
          Y + size * sin(i * 0.175),
          orange,
          0.6,
        );
      }
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) s.dot(X + i, Y + j, n < 5 ? gold : orange);
  }
}
export function ring(s, cx, cy, r, stack, t) {
  const total = stack.reduce((a, [, n]) => a + n, 0);
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y) / r;
      if (d < 0.64 || d > 1) continue;
      let p = (atan2(x, -y) / (2 * PI) + 1) % 1;
      if (p > Math.min(1, t * 1.4)) continue;
      for (let k = 0; k < stack.length; k++) {
        const part = stack[k][1] / total;
        if (p < part) {
          if (p > 0.009)
            s.dot(
              cx + x,
              cy + y,
              palette[k],
              d > 0.94 || d < 0.69 ? 1 : 0.66 + 0.21 * sin(30 * p - t * 2),
            );
          break;
        }
        p -= part;
      }
    }
}

// Cloud silhouette and tapered cutout based on www.cloudflare.com/favicon.ico.
// Coordinates are in the cropped mark's 84 by 38 design space.
export function cloud(s, top, rows) {
  const h = Math.min(rows * 4, Math.floor(((s.w - 2) * 2 * 38) / 84)),
    w = Math.round((h * 84) / 38);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = ((i + 0.5) * 84) / w,
        y = ((j + 0.5) * 38) / h;
      const circle = (a, b, r) => Math.hypot(x - a, y - b) <= r;
      const right = x > 63 + (38 - y) * 0.32;
      const gap = Math.max(0.85, 12 / h);
      if (Math.abs(x - 63 - (38 - y) * 0.32) < gap) continue;
      if (
        right
          ? !circle(67, 34, 17)
          : !(
              circle(45, 20, 20) ||
              circle(21, 21, 9) ||
              circle(14, 37, 14) ||
              (y > 22 && x > 14)
            )
      )
        continue;
      if (
        x > 22 &&
        x < 76 &&
        Math.abs(y - 28.5) <
          Math.max(19 / h, 0.55 + 6 * Math.exp(-Math.abs(x - 66) / 4))
      )
        continue;
      s.dot(
        s.w - Math.floor(w / 2) + i,
        top * 4 + j,
        right ? gold : orange,
        0.98 - (0.38 * y) / 38 + 0.09 * Math.sin(x * 0.25),
      );
    }
}

// Draw in the lower band of a headline tile, below the label.
export function headlineArt(p, top, index, http) {
  const padding = p.h >= 6 ? 2 : 0;
  const w = p.w * 2,
    h = (p.h - top) * 4 - padding;
  if (h < 4) return;
  const dot = (x, y, c, v) => {
    if (y >= 0 && y < h) p.dot(x, top * 4 + padding + y, c, v);
  };
  if (index === 0) {
    // Staggered isometric blocks with separately lit faces.
    const side = Math.max(4, Math.round(Math.min(w / 10, h * 0.46)));
    for (let row = 0; row < 3; row++) {
      for (let cx = (row % 2) * side; cx < w + side; cx += side * 2) {
        const cy = Math.round(
          h * (0.42 + 0.31 * row + 0.14 * cos(cx * 0.22 + row)),
        );
        for (let dx = -side; dx < side; dx++) {
          const edge = Math.floor((side - abs(dx)) / 2);
          for (let j = -edge; j <= edge + side; j++) {
            const face = j <= edge ? gold : dx < 0 ? orange : "aa4125";
            dot(
              cx + dx,
              cy + j,
              face,
              j === -edge || j === edge ? 1 : j < edge ? 0.83 : 0.55,
            );
          }
        }
      }
    }
  } else if (index === 1) {
    // Latitude and longitude on a rising wireframe globe.
    const r = Math.min(w * 0.46, h * 1.85);
    for (let x = 0; x < w; x++) {
      const u = (x - w / 2) / r;
      for (let y = 0; y < h; y++) {
        const v = (r + 1 - y) / r,
          z = 1 - u * u - v * v;
        if (z < 0) {
          if (z > -0.55) dot(x, y, "a44581", 0.23 * (1 + z / 0.55));
          continue;
        }
        const lat = Math.asin(v * 0.88 + sqrt(z) * 0.475);
        const lon = atan2(u, sqrt(z) * 0.88 - v * 0.475);
        const grid = abs(sin(lat * 7)) < 0.19 || abs(sin(lon * 10)) < 0.22;
        dot(
          x,
          y,
          z < 0.09 ? "ffabd8" : grid ? pink : "922c65",
          grid || z < 0.09 ? 1 : 0.4,
        );
      }
    }
  } else if (index === 2) {
    if (!http?.length) return;
    const max = Math.max(1, ...http.map((r) => r.hits));
    for (let x = 0; x < w; x++) {
      const t = (x / (w - 1)) * (http.length - 1),
        i = Math.floor(t);
      const a = http[i].hits,
        b = http[i + 1]?.hits ?? a;
      const y = Math.round((h - 1) * (1 - (a + (b - a) * (t - i)) / max));
      for (let j = y; j < h; j++)
        dot(
          x,
          j,
          j <= y + 1 ? mint : "24a996",
          j <= y + 1 ? 1 : 0.75 - ((j - y) / h) * 0.62,
        );
    }
  } else {
    // Layered ribbons with a bright leading edge.
    for (let x = 0; x < w; x++) {
      const u = x / w;
      for (let k = 0; k < 6; k++) {
        const y =
          h *
          (0.47 +
            0.22 * sin(u * 7 + k * 0.53) +
            0.12 * cos(12 * u - k * 0.36) +
            k * 0.043);
        dot(x, y, k === 0 ? "c2cdff" : k < 3 ? blue : "5757bb");
        dot(x, y + 1, k < 2 ? blue : "5657a8", 0.52);
      }
    }
  }
}

// Small monochrome sprites, scaled to the available Braille dot grid.
const productMarks = {
  Workers: [
    0x01f8, 0x03f0, 0x07e0, 0x0fc0, 0x1f80, 0x3f00, 0x7ffe, 0x7ffc, 0x03f8,
    0x03f0, 0x07e0, 0x07c0, 0x0f80, 0x0f00, 0x0c00, 0x0800,
  ],
  D1: [
    0x0ff0, 0x3ffc, 0x7ffe, 0x3ffc, 0x4ff2, 0x700e, 0x7ffe, 0x3ffc, 0x4ff2,
    0x700e, 0x7ffe, 0x3ffc, 0x4ff2, 0x700e, 0x3ffc, 0x0ff0,
  ],
  R2: [
    0x0ff0, 0x7ffe, 0xe007, 0x7ffe, 0x3ffc, 0x3ffc, 0x399c, 0x399c, 0x1998,
    0x1998, 0x1998, 0x1998, 0x0ff0, 0x0ff0, 0x07e0, 0x0000,
  ],
};
// Keep the key horizontal and fit its long blade independently of the square sprites.
function keyMark(s, top, height, color, t) {
  const width = Math.min(s.w * 2 - 6, Math.floor(height * 4 * 2.3));
  const scale = width / 46;
  for (let j = 0; j < height * 4; j++) {
    const y = (j + 0.5 - height * 2) / scale;
    for (let i = 0; i < width; i++) {
      const x = (i + 0.5) / scale;
      const radius = Math.hypot(x - 10, y);
      const bow = radius <= 10 && Math.hypot(x - 6, y) > 3;
      const teeth = Math.max(
        0,
        3 - Math.abs(x - 30),
        2.4 - Math.abs(x - 37),
        2 - Math.abs(x - 42),
      );
      const blade =
        x >= 16 && y >= -3.5 + teeth && y <= 3.5 && x + Math.abs(y) <= 46;
      const shoulder = x >= 20 && x <= 22 && Math.abs(y) < 5;
      if (!bow && !blade && !shoulder) continue;
      const groove = x > 17 && y > 0 && y < 1.5;
      const shine = Math.cos(x * 0.25 - t * 2);
      s.dot(
        s.w - width / 2 + i,
        top * 4 + j,
        shine > 0.97 && !groove ? ink : color,
        groove ? 0.2 : radius > 9 || blade ? 1 : 0.8 + 0.16 * shine,
      );
    }
  }
}
export function productMark(s, name, top, height, color, t) {
  if (name === "KV") return keyMark(s, top, height, color, t);
  const sprite = productMarks[name];
  if (!sprite) return;
  const size = Math.min(height * 4, s.w * 2 - 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const row = sprite[Math.floor((16 * y) / size)];
      if (row & (0x8000 >> Math.floor((16 * x) / size))) {
        const gleam = Math.cos((7 * (x + y)) / size - 2 * t);
        s.dot(
          s.w - size / 2 + x,
          top * 4 + y,
          gleam > 0.97 ? ink : color,
          0.78 + 0.2 * gleam,
        );
      }
    }
}
