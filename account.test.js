import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveAccount } from "./data.js";

const first = "a".repeat(32),
  second = "b".repeat(32);
const read = (_, fn) => fn();
function profile(ids) {
  return async (args) => {
    if (args.includes("--dry-run"))
      return { url: "/accounts/<account-id>/workers/" };
    assert.deepEqual(args, ["auth", "whoami"]);
    return { accounts: ids.map((id) => ({ id })) };
  };
}

test("resolve a placeholder from the sole profile account", async () => {
  assert.equal(await resolveAccount(undefined, profile([first]), read), first);
});
test("require an explicit choice instead of using the first account", async () => {
  await assert.rejects(
    resolveAccount(undefined, profile([first, second]), read),
    /--account/,
  );
  assert.equal(
    await resolveAccount(
      undefined,
      profile([first, second]),
      read,
      async (accounts) => accounts[1].id,
    ),
    second,
  );
  assert.equal(await resolveAccount(second, assert.fail, read), second);
  await assert.rejects(
    resolveAccount("invalid", assert.fail, read),
    /account ID/,
  );
});
test("respect a concrete account selected by cf", async () => {
  const cf = async () => ({ url: "/accounts/" + second + "/workers/" });
  assert.equal(await resolveAccount(undefined, cf, read), second);
});
