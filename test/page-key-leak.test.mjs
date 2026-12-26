import { test, before, after } from "node:test";
import assert from "node:assert/strict";

const KEY = "test-secret-key-do-not-leak";
process.env.MCP_API_KEY = KEY;
process.env.ADB_DEVICE = "127.0.0.1:1";

const { startHttpServer } = await import("../server.mjs");
let srv, base;

before(async () => {
  srv = startHttpServer(0);
  await new Promise((r) => srv.once("listening", r));
  base = `http://127.0.0.1:${srv.address().port}`;
});
after(() => new Promise((r) => srv.close(r)));

for (const path of ["/", "/view", "/chat"]) {
  test(`${path} never contains the server key, and its scripts parse`, async () => {
    const html = await (await fetch(base + path)).text();
    assert.ok(!html.includes(KEY));
    for (const [, js] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(js);
  });
}

test("device routes reject requests without the key", async () => {
  for (const path of ["/api/info", "/tools", "/stream", "/screenshot.png"]) {
    assert.equal((await fetch(base + path)).status, 401, path);
  }
});
