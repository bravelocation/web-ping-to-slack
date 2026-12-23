const assert = require("node:assert/strict");
const { test } = require("node:test");
const settings = require("../settings");
const { handler } = require("../lambda");

test("awaits Slack delivery and alerts only on failed site checks", async (t) => {
    const oldUrls = settings.urls;
    const oldWebhook = process.env.SLACK_WEBHOOK_URL;
    settings.urls = ["https://example.invalid/healthy", "https://example.invalid/down", "https://example.invalid/redirect", "https://example.invalid/network"];
    process.env.SLACK_WEBHOOK_URL = "https://example.invalid/slack";
    t.after(() => {
        settings.urls = oldUrls;
        if (oldWebhook === undefined) delete process.env.SLACK_WEBHOOK_URL;
        else process.env.SLACK_WEBHOOK_URL = oldWebhook;
    });

    const calls = [];
    let finish;
    const wait = new Promise(resolve => { finish = resolve; });
    t.after(finish);

    t.mock.method(globalThis, "fetch", async (url, options) => {
        calls.push({ url, options });
        if (url.endsWith("/slack")) {
            await wait;
            return new Response("ok");
        }
        if (url.endsWith("/network")) throw new Error("network failure");
        return new Response("test", {
            status: url.endsWith("/healthy") ? 200 : url.endsWith("/redirect") ? 301 : 503
        });
    });

    let resolved = false;
    const run = handler().then(() => { resolved = true; });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(resolved, false);
    const messages = calls.filter(call => call.url.endsWith("/slack")).map(call => JSON.parse(call.options.body).text);
    assert.equal(messages.length, 3);
    assert(messages.some(message => message.includes("/down (503)")));
    assert(messages.some(message => message.includes("/redirect (301)")));
    assert(messages.some(message => message.includes("/network (999)")));
    assert(!messages.some(message => message.includes("/healthy")));
    assert.equal(calls.find(call => call.url.endsWith("/healthy")).options.redirect, "manual");
    finish();
    await run;
    assert.equal(resolved, true);
});
