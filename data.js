import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);
const day = 86400000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
export function dates(now) {
  const end = Date.parse(iso(now));
  return Array.from({ length: 30 }, (_, i) => iso(end + (i - 30) * day));
}
export async function load({
  chooseAccount,
  account: requested = process.env.CLOUDFLARE_ACCOUNT_ID,
  profile,
  now = new Date(),
  demo = false,
  report = () => {},
} = {}) {
  const days = dates(now),
    year = now.getUTCFullYear();
  if (demo) return sample(days, year);
  const warnings = [];
  const env = { ...process.env };
  async function cf(args) {
    const { stdout } = await run(
      "cf",
      [...args, ...(profile ? ["--profile", profile] : [])],
      { env, timeout: 22000, maxBuffer: 16 * 1024 * 1024 },
    );
    return JSON.parse(stdout);
  }
  async function pages(cmd, size = 100, flags = []) {
    const rows = [];
    for (let page = 1; page <= 100; page++) {
      const batch = await cf([
        ...cmd.split(" "),
        ...flags,
        "--per-page",
        String(size),
        "--page",
        String(page),
      ]);
      if (!Array.isArray(batch)) throw Error();
      rows.push(...batch);
      if (batch.length < size) return rows;
    }
    throw Error("page limit");
  }
  async function read(label, fn) {
    try {
      return await fn();
    } catch (e) {
      if (e.code === "ENOENT")
        throw Error("Install the Cloudflare cf CLI or run with --demo.");
      warnings.push(label);
    } finally {
      report(label);
    }
  }
  const account = await resolveAccount(requested, cf, read, chooseAccount);
  if (account) env.CLOUDFLARE_ACCOUNT_ID = account;
  async function query(sql) {
    const { data } = await cf([
      "analytics",
      "sql",
      "post",
      "--scope-account-tag",
      account,
      "--time-range-start",
      days[0] + "T00:00:00Z",
      "--time-range-end",
      days.at(-1) + "T23:59:59.999Z",
      "--query",
      sql,
    ]);
    return data;
  }
  async function traffic() {
    const rows = await query(
      "SELECT toDate(timestamp) AS day, sum(sampleInterval) AS hits, sum(edgeResponseBytes * sampleInterval) AS bytes FROM events.httpRequests WHERE requestSource = 'eyeball' GROUP BY 1 ORDER BY 1 LIMIT 31",
    );
    if (
      !rows.length ||
      rows.some(
        (r) =>
          !days.includes(r.day) ||
          [r.hits, r.bytes].some(
            (v) => v == null || !Number.isFinite(+v) || +v < 0,
          ),
      )
    )
      throw Error();
    return rows.map((r) => ({ day: r.day, hits: +r.hits, bytes: +r.bytes }));
  }
  function analytics(field, label) {
    if (!account) return;
    return read(label, async () => {
      const data = await query(
        "SELECT " +
          field +
          " AS label, sum(sampleInterval) AS hits FROM events.workersInvocations GROUP BY 1 ORDER BY 2 DESC LIMIT 1000",
      );
      return data.map(({ label, hits }) => {
        if (!Number.isFinite(+hits)) throw Error();
        return [String(label || "Unknown"), +hits];
      });
    });
  }
  const [daily, locations, scripts, workers, d1, kv, r2, http, domains] =
    await Promise.all([
      analytics("toDate(timestamp)", "daily traffic"),
      analytics("coloCode", "locations"),
      analytics("scriptName", "top Workers"),
      read("Workers", () => pages("workers scripts search")),
      read("D1", () => pages("d1 list")),
      read("KV", () => pages("kv namespaces list")),
      read("R2", async () => {
        const { buckets } = await cf([
          "r2",
          "buckets",
          "list",
          "--per-page",
          "1000",
        ]);
        if (buckets.length >= 1000) throw Error();
        return buckets.length;
      }),
      account ? read("HTTP traffic", traffic) : undefined,
      account
        ? read(
            "domains",
            async () =>
              (await pages("zones list", 50, ["--account-id", account])).length,
          )
        : undefined,
    ]);
  const stack = Object.entries({
    Workers: workers?.length,
    D1: d1?.length,
    KV: kv?.length,
    R2: r2,
  }).filter(([, n]) => n != null);
  if (
    !stack.length &&
    !daily &&
    !locations &&
    !scripts &&
    !http &&
    domains == null
  )
    throw Error(
      "Could not read Cloudflare data. Check cf auth login, your selected profile and account permissions. Try --demo for an offline tour.",
    );
  return {
    days,
    year,
    daily,
    locations,
    http,
    domains,
    scripts,
    created: workers?.map((w) => w.created_on),
    stack,
    warnings,
  };
}
export async function resolveAccount(requested, cf, read, chooseAccount) {
  const valid = /^[a-f0-9]{32}$/;
  if (requested != null) {
    if (!valid.test(requested))
      throw Error("Expected a 32-character Cloudflare account ID.");
    return requested;
  }
  const choices = await read("account selection", async () => {
    const { url } = await cf(["workers", "scripts", "search", "--dry-run"]);
    const id = url.match(/\/accounts\/([a-f0-9]{32})\//)?.[1];
    if (id) return [{ id }];
    const { accounts } = await cf(["auth", "whoami"]);
    if (!accounts?.length || accounts.some((a) => !valid.test(a.id)))
      throw Error();
    return accounts;
  });
  if (choices?.length > 1) {
    if (chooseAccount) return chooseAccount(choices);
    throw Error(
      "Multiple Cloudflare accounts. Run cf auth whoami with the same profile, then pass --account <ID> to cf-wrapped.",
    );
  }
  return choices?.[0].id;
}
function sample(days, year) {
  const daily = days.map((d, i) => [
    d,
    Math.round(
      16000 + Math.sin(i * 0.89) * 8400 + i * 1120 + (i === 21 ? 62000 : 0),
    ),
  ]);
  const total = daily.reduce((s, [, n]) => s + n, 0);
  const rank = (labels, weights) =>
    labels
      .split(" ")
      .map((l, i) => [l, Math.floor((total * weights[i]) / 100)]);
  return {
    days,
    year,
    daily,
    domains: 12,
    http: daily.map(([day, n], i) => ({
      day,
      hits: 3 * n,
      bytes: n * (92000 + 25000 * (i % 4)),
    })),
    locations: rank(
      "SIN AMS SFO BOM LHR CDG NRT GRU SYD JNB",
      [24, 18, 14, 12, 9, 8, 6, 4, 3, 2],
    ),
    scripts: rank(
      "midnight-api image-forge hello-world pixel-radio sidequest",
      [46, 24, 16, 9, 5],
    ),
    created: Array.from(
      { length: 32 },
      (_, i) =>
        year +
        "-" +
        String(1 + ((i * 7 + (i % 5)) % 12)).padStart(2, "0") +
        "-01",
    ),
    stack: [
      ["Workers", 48],
      ["D1", 14],
      ["KV", 23],
      ["R2", 9],
    ],
    warnings: [],
    demo: true,
  };
}
