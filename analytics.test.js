import { test } from "node:test";
import assert from "node:assert/strict";
import { load } from "./data.js";
import { story, frame } from "./story.js";

test("the closing grid includes traffic when cf leaves the dry-run account unresolved", async () => {
  const queries = [];
  const data = await load({
    account: null,
    now: new Date("2026-12-22T02:00Z"),
    async execute(_, args) {
      let result = [];
      if (args.includes("--dry-run"))
        result = { url: "/accounts/<account-id>/workers/" };
      if (args[0] === "r2") result = { buckets: [] };
      if (args[0] === "sql") {
        queries.push(args);
        const sql = args[2];
        const day = "2026-12-21";
        result = {
          data: sql.includes("events.httpRequests")
            ? [{ day, hits: "789", bytes: "456" }]
            : [
                {
                  label: sql.includes("coloCode")
                    ? "AMS"
                    : sql.includes("scriptName")
                      ? "private-worker"
                      : day,
                  hits: "123",
                },
              ],
        };
      }
      return { stdout: JSON.stringify(result) };
    },
  });
  assert.equal(queries.length, 4);
  assert.deepEqual(data.warnings, ["domains"]);
  for (const args of queries) {
    assert.equal(args[1], "query");
    assert.deepEqual(args.slice(3), [
      "--time-since",
      "2026-11-22T00:00:00Z",
      "--time-until",
      "2026-12-21T23:59:59.999Z",
    ]);
  }
  assert.deepEqual(data.daily, [["2026-12-21", 123]]);
  assert.deepEqual(data.locations, [["AMS", 123]]);
  assert.deepEqual(data.scripts, [["private-worker", 123]]);
  const book = story(data);
  const grid = frame(book, book.slides.length - 1, 112, 32, 1).chars.join("");
  assert.match(grid, /789/);
  assert.match(grid, /456/);
  assert.match(grid, /123/);
  assert.doesNotMatch(grid, /private-worker/);
});
