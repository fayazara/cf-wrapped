export const ink = "faf5e9",
  muted = "a0a5bc",
  orange = "ff883b",
  mint = "69fac5",
  pink = "ff70b1",
  blue = "8da1ff",
  gold = "ffce65",
  dim = "333651",
  bg = "090a17";
export const palette = [orange, blue, mint, pink, gold];
const bits = [1, 8, 2, 16, 4, 32, 64, 128];
const thresholds = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const font = {
  W: "11111115151b11",
  R: "1e11111e141211",
  A: "0e11111f111111",
  P: "1e11111e101010",
  E: "1f10101e10101f",
  D: "1e11111111111e",
  0: "0e11131519110e",
  1: "040c040404040e",
  2: "0e11010204081f",
  3: "1e01010e01011e",
  4: "02060a121f0202",
  5: "1f10101e01011e",
  6: "0e10101e11110e",
  7: "1f010204080808",
  8: "0e11110e11110e",
  9: "0e11110f01010e",
  K: "11121418141211",
  M: "111b1515111111",
  B: "1e11111e11111e",
  T: "1f040404040404",
  ".": "00000000000606",
};
export const clean = (s) => String(s).replace(/[^ -~]/g, "?");
const colors = new Map();
function color(hex) {
  if (!colors.has(hex))
    colors.set(
      hex,
      "\x1b[38;2;" +
        hex
          .match(/../g)
          .map((v) => parseInt(v, 16))
          .join(";") +
        "m",
    );
  return colors.get(hex);
}
export class Screen {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.chars = Array(w * h).fill(" ");
    this.colors = Array(w * h).fill(ink);
  }
  put(x, y, c, col) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = x + y * this.w;
    this.chars[i] = c;
    this.colors[i] = col;
  }
  text(x, y, s, col = ink) {
    for (const c of s) this.put(x++, y, c, col);
  }
  center(y, s, col) {
    this.text((this.w - s.length) / 2, y, s, col);
  }
  dot(x, y, col, v = 1) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (
      x < 0 ||
      y < 0 ||
      x >= this.w * 2 ||
      y >= this.h * 4 ||
      v * 16 <= thresholds[(x % 4) + 4 * (y % 4)]
    )
      return;
    const i = (x >> 1) + (y >> 2) * this.w;
    const previous = this.chars[i].charCodeAt(0) - 0x2800;
    this.chars[i] = String.fromCharCode(
      0x2800 |
        (previous >= 0 && previous < 256 ? previous : 0) |
        bits[(y % 4) * 2 + (x % 2)],
    );
    this.colors[i] = col;
  }
  big(y, s, col = ink, x = null, available = this.w - 4) {
    const unit = Math.min(2, Math.floor(available / (6 * s.length - 1)));
    const gap =
      unit === 1
        ? Math.min(
            3,
            Math.floor((available - 5 * s.length) / Math.max(1, s.length - 1)),
          )
        : unit;
    if (!unit) {
      this.text(x ?? (this.w - s.length) / 2, y + 1, s, col);
      return;
    }
    const left = Math.floor(
      x ?? (this.w - (5 * unit * s.length + gap * (s.length - 1))) / 2,
    );
    for (let j = 0; j < s.length; j++) {
      const rows = font[s[j]].match(/../g).map((n) => parseInt(n, 16));
      for (let r = 0; r < 4; r++)
        for (let k = 0; k < 5 * unit; k++) {
          const mask = 16 >> Math.floor(k / unit),
            index =
              Number(!!(rows[r * 2] & mask)) + 2 * !!(rows[r * 2 + 1] & mask);
          if (index)
            this.put(
              left + j * (5 * unit + gap) + k,
              y + r,
              " ▀▄█"[index],
              col,
            );
        }
    }
  }
  tile(x, y, panel, tint) {
    this.backgrounds ??= Array(this.w * this.h).fill(bg);
    for (let j = 0; j < panel.h; j++)
      for (let i = 0; i < panel.w; i++) {
        const src = j * panel.w + i,
          dest = (y + j) * this.w + x + i;
        this.chars[dest] = panel.chars[src];
        this.colors[dest] = panel.colors[src];
        this.backgrounds[dest] = tint;
      }
  }
  ansi() {
    let out = "\x1b[0;48;2;9;10;23m",
      last = "",
      backdrop = bg;
    for (let i = 0; i < this.chars.length; i++) {
      if (i % this.w === 0) out += "\x1b[" + (1 + i / this.w) + ";1H";
      const fill = this.backgrounds?.[i] ?? bg;
      if (fill !== backdrop) {
        out += color(fill).replace("[38;", "[48;");
        backdrop = fill;
      }
      const c = this.chars[i],
        col = this.colors[i];
      if (c !== " " && last !== col) {
        out += color(col);
        last = col;
      }
      out += c;
    }
    return out + "\x1b[0m";
  }
}
