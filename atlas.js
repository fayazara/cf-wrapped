import { geoEquirectangular, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const atlas = JSON.parse(
  readFileSync("node_modules/world-atlas/land-110m.json"),
);
const width = 720,
  height = 360,
  rows = Array.from({ length: height }, () => []);
let start, prev;
function lineTo(x, y) {
  const [a, b] = prev;
  for (
    let j = Math.max(0, Math.ceil(Math.min(b, y) - 0.5));
    j < Math.min(height, Math.max(b, y) - 0.5);
    j++
  )
    rows[j].push(a + ((x - a) * (j + 0.5 - b)) / (y - b));
  prev = [x, y];
}
geoPath(
  geoEquirectangular()
    .translate([360, 180])
    .scale(360 / Math.PI),
  {
    beginPath() {},
    moveTo(x, y) {
      start = prev = [x, y];
    },
    lineTo,
    closePath() {
      lineTo(...start);
    },
  },
)(feature(atlas, atlas.objects.land));
const land = Buffer.alloc((width * height) / 8);
rows.forEach((row, y) => {
  row.sort((a, b) => a - b);
  for (let i = 0; i < row.length; i += 2)
    for (
      let x = Math.max(0, Math.ceil(row[i] - 0.5));
      x < Math.min(width, row[i + 1] - 0.5);
      x++
    )
      land[y * 90 + (x >> 3)] |= 1 << (x % 8);
});
writeFileSync("assets/land.bin", land);
const cities = JSON.parse(
  execFileSync("curl", [
    "-fsSL",
    "https://speed.cloudflare.com/locations",
    "-H",
    "Origin: https://speed.cloudflare.com",
  ]),
);
writeFileSync(
  "assets/cities.json",
  JSON.stringify(
    Object.fromEntries(
      cities.map(({ iata, lat, lon, city }) => [iata, [lat, lon, city]]),
    ),
  ),
);
